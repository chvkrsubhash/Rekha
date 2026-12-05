import crypto from 'crypto';
import { ObjectId } from 'mongodb';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getCollection, getDatabase } from './_lib/db';
import {
  getAuthUser,
  hashPassword,
  isTeacherRole,
  serializeUser,
  signAccessToken,
  signRefreshToken,
  verifyPassword,
  verifyToken,
} from './_lib/auth';
import { generateClassroomCode, isValidObjectId, serializeDoc } from './_lib/serialize';

const BUILTIN_TEMPLATES = [
  {
    id: 'builtin-math-lesson',
    title: 'Mathematics Problem Solving',
    category: 'school',
    subject: 'Mathematics',
    background: 'grid',
    description: 'Structured layout with Given, Formula, Step-by-Step Solution, and Final Answer.',
  },
  {
    id: 'builtin-science-lesson',
    title: 'Science Concept & Diagram',
    category: 'school',
    subject: 'Science',
    background: 'white',
    description: 'Two-column board for diagram explanation and key definitions.',
  },
  {
    id: 'builtin-seating-puzzle',
    title: 'Circular Seating Arrangement',
    category: 'competitive',
    subject: 'Logical Reasoning',
    background: 'white',
    description: '8-person circular seating puzzle template for competitive exam coaching.',
  },
  {
    id: 'builtin-telugu-handwriting',
    title: 'Telugu & Hindi Handwriting Practice',
    category: 'language',
    subject: 'Languages',
    background: 'cornell',
    description: 'Ruled handwriting practice sheet with Unicode text support.',
  },
];

function getSegments(req: VercelRequest): string[] {
  const url = (req.url || '').split('?')[0];
  return url.replace(/^\/api\/(v1\/)?/, '').split('/').filter(Boolean);
}

function setCors(res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

function sendError(res: VercelResponse, status: number, detail: string) {
  return res.status(status).json({ detail });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCors(res);
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  const segments = getSegments(req);
  const method = (req.method || 'GET').toUpperCase();
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;

  try {
    // ─── Health ───────────────────────────────────────────────────────────────
    if (segments[0] === 'health' && method === 'GET') {
      await getDatabase();
      return res.status(200).json({
        status: 'healthy',
        app: 'Rekha',
        company: 'AkashaVyom Labs',
        runtime: 'vercel-serverless',
        database: 'mongodb',
      });
    }

    // ─── Auth (/api/v1/auth/*) ────────────────────────────────────────────────
    if (segments[0] === 'auth') {
      const action = segments[1];
      const users = await getCollection('users');

      if (action === 'register' && method === 'POST') {
        const fullName = String(body.full_name || '').trim();
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        const role = String(body.role || 'teacher');
        const institutionName = body.institution_name ? String(body.institution_name).trim() : null;

        if (!fullName) return sendError(res, 422, 'Full name cannot be blank.');
        if (!email || !email.includes('@')) return sendError(res, 422, 'Valid email is required.');
        if (password.length < 8) return sendError(res, 422, 'Password must be at least 8 characters.');
        if (!['teacher', 'student', 'tutor', 'admin'].includes(role)) {
          return sendError(res, 422, 'Invalid role.');
        }

        const existing = await users.findOne({ email });
        if (existing) {
          return sendError(res, 409, 'An account with this email address already exists.');
        }

        const now = new Date();
        const userDoc = {
          full_name: fullName,
          email,
          hashed_password: await hashPassword(password),
          role,
          institution_id: null,
          institution_name: institutionName,
          avatar_url: null,
          is_active: true,
          created_at: now,
          updated_at: now,
        };
        const result = await users.insertOne(userDoc);
        const id = String(result.insertedId);

        return res.status(201).json({
          access_token: signAccessToken(id),
          refresh_token: signRefreshToken(id),
          token_type: 'bearer',
          user: serializeUser({ ...userDoc, _id: result.insertedId }),
        });
      }

      if (action === 'login' && method === 'POST') {
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        const user = await users.findOne({ email });

        if (!user || !(await verifyPassword(password, String(user.hashed_password || '')))) {
          return sendError(res, 401, 'Incorrect email or password.');
        }
        if (user.is_active === false) {
          return sendError(res, 403, 'Your account has been deactivated.');
        }

        const id = String(user._id);
        return res.status(200).json({
          access_token: signAccessToken(id),
          refresh_token: signRefreshToken(id),
          token_type: 'bearer',
          user: serializeUser(user),
        });
      }

      if (action === 'refresh' && method === 'POST') {
        const refreshToken = String(body.refresh_token || '');
        try {
          const payload = verifyToken(refreshToken);
          if (payload.type !== 'refresh') {
            return sendError(res, 401, 'Refresh token required.');
          }
          const user = await users.findOne({ _id: new ObjectId(payload.sub), is_active: true });
          if (!user) return sendError(res, 401, 'User not found.');
          return res.status(200).json({
            access_token: signAccessToken(String(user._id)),
            token_type: 'bearer',
          });
        } catch {
          return sendError(res, 401, 'Invalid or expired refresh token.');
        }
      }

      if (action === 'me') {
        const user = await getAuthUser(req);
        if (!user) return sendError(res, 401, 'Could not validate credentials.');

        if (method === 'GET') {
          return res.status(200).json(serializeUser(user));
        }
        if (method === 'PUT') {
          const updates: Record<string, unknown> = { updated_at: new Date() };
          if (body.full_name !== undefined) updates.full_name = String(body.full_name).trim();
          if (body.avatar_url !== undefined) updates.avatar_url = body.avatar_url;
          await users.updateOne({ _id: user._id }, { $set: updates });
          const updated = await users.findOne({ _id: user._id });
          return res.status(200).json(serializeUser(updated!));
        }
      }

      return sendError(res, 404, 'Auth endpoint not found.');
    }

    // ─── Require Auth for all remaining endpoints ─────────────────────────────
    const currentUser = await getAuthUser(req);
    if (!currentUser) {
      return sendError(res, 401, 'Authentication required.');
    }

    // ─── Whiteboards (/api/v1/whiteboards/*) ──────────────────────────────────
    if (segments[0] === 'whiteboards') {
      const whiteboards = await getCollection('whiteboards');
      const pagesCol = await getCollection('whiteboard_pages');
      const objectsCol = await getCollection('canvas_objects');
      const wbId = segments[1];

      // GET /whiteboards
      if (!wbId && method === 'GET') {
        const list = await whiteboards
          .find({ teacher_id: currentUser._id, is_deleted: { $ne: true } })
          .sort({ updated_at: -1 })
          .limit(100)
          .toArray();
        return res.status(200).json(list.map(serializeDoc));
      }

      // POST /whiteboards
      if (!wbId && method === 'POST') {
        if (!isTeacherRole(currentUser.role)) {
          return sendError(res, 403, 'Teacher or administrator access required.');
        }
        const now = new Date();
        const pageId = crypto.randomUUID();
        const wbDoc = {
          title: String(body.title || 'Untitled Whiteboard'),
          subject: body.subject ? String(body.subject) : null,
          lesson_id: body.lesson_id && isValidObjectId(String(body.lesson_id)) ? new ObjectId(String(body.lesson_id)) : null,
          teacher_id: currentUser._id,
          is_deleted: false,
          created_at: now,
          updated_at: now,
        };
        const resWb = await whiteboards.insertOne(wbDoc);
        const pageDoc = {
          whiteboard_id: resWb.insertedId,
          page_id: pageId,
          name: 'Page 1',
          order: 0,
          background: 'white',
          created_at: now,
          updated_at: now,
        };
        await pagesCol.insertOne(pageDoc);

        return res.status(201).json({
          ...serializeDoc({ ...wbDoc, _id: resWb.insertedId }),
          pages: [serializeDoc(pageDoc)],
        });
      }

      if (!wbId || !isValidObjectId(wbId)) {
        return sendError(res, 404, 'Whiteboard not found.');
      }
      const wbOid = new ObjectId(wbId);
      const wb = await whiteboards.findOne({ _id: wbOid, is_deleted: { $ne: true } });
      if (!wb) return sendError(res, 404, 'Whiteboard not found.');
      if (String(wb.teacher_id) !== String(currentUser._id)) {
        return sendError(res, 403, 'Access denied.');
      }

      // /whiteboards/:id
      if (segments.length === 2) {
        if (method === 'GET') {
          const pages = await pagesCol.find({ whiteboard_id: wbOid }).sort({ order: 1 }).toArray();
          const allObjects = await objectsCol.find({ whiteboard_id: wbOid }).sort({ z_index: 1 }).toArray();
          const byPage = new Map<string, Record<string, unknown>[]>();
          for (const o of allObjects) {
            const pid = String(o.page_id);
            const arr = byPage.get(pid) || [];
            arr.push(serializeDoc(o));
            byPage.set(pid, arr);
          }
          return res.status(200).json({
            ...serializeDoc(wb),
            pages: pages.map((p) => ({
              ...serializeDoc(p),
              objects: byPage.get(String(p.page_id)) || [],
            })),
          });
        }

        if (method === 'PUT') {
          const updates: Record<string, unknown> = { updated_at: new Date() };
          if (body.title !== undefined) updates.title = String(body.title);
          if (body.subject !== undefined) updates.subject = body.subject;
          await whiteboards.updateOne({ _id: wbOid }, { $set: updates });

          // Support full snapshot autosave from useAutosave.ts
          if (Array.isArray(body.pages)) {
            const now = new Date();
            await pagesCol.deleteMany({ whiteboard_id: wbOid });
            const pageDocs = (body.pages as Array<Record<string, unknown>>).map((p, idx) => ({
              whiteboard_id: wbOid,
              page_id: String(p.id || p.page_id || crypto.randomUUID()),
              name: String(p.title || p.name || `Page ${idx + 1}`),
              order: typeof p.index === 'number' ? p.index : idx,
              background:
                typeof p.background === 'object' && p.background !== null
                  ? String((p.background as Record<string, unknown>).type || 'white')
                  : String(p.background || 'white'),
              created_at: now,
              updated_at: now,
            }));
            if (pageDocs.length > 0) await pagesCol.insertMany(pageDocs);
          }

          if (Array.isArray(body.objects)) {
            const now = new Date();
            await objectsCol.deleteMany({ whiteboard_id: wbOid });
            const objDocs = (body.objects as Array<Record<string, unknown>>).map((o, idx) => ({
              ...o,
              object_id: String(o.id || o.object_id || crypto.randomUUID()),
              whiteboard_id: wbOid,
              page_id: String(o.pageId || o.page_id || ''),
              z_index: typeof o.zIndex === 'number' ? o.zIndex : idx,
              author_id: currentUser._id,
              updated_at: now,
            }));
            if (objDocs.length > 0) await objectsCol.insertMany(objDocs);
          }

          return res.status(200).json({ success: true });
        }

        if (method === 'DELETE') {
          await whiteboards.updateOne({ _id: wbOid }, { $set: { is_deleted: true, updated_at: new Date() } });
          return res.status(204).end();
        }
      }

      // POST /whiteboards/:id/duplicate
      if (segments.length === 3 && segments[2] === 'duplicate' && method === 'POST') {
        const now = new Date();
        const newWb = {
          title: `${wb.title} (Copy)`,
          subject: wb.subject || null,
          lesson_id: wb.lesson_id || null,
          teacher_id: currentUser._id,
          is_deleted: false,
          created_at: now,
          updated_at: now,
        };
        const resNew = await whiteboards.insertOne(newWb);
        const origPages = await pagesCol.find({ whiteboard_id: wbOid }).toArray();
        for (const p of origPages) {
          const newPageId = crypto.randomUUID();
          await pagesCol.insertOne({
            whiteboard_id: resNew.insertedId,
            page_id: newPageId,
            name: p.name,
            order: p.order,
            background: p.background,
            created_at: now,
            updated_at: now,
          });
          const origObjs = await objectsCol.find({ whiteboard_id: wbOid, page_id: p.page_id }).toArray();
          if (origObjs.length > 0) {
            await objectsCol.insertMany(
              origObjs.map((o) => {
                const { _id: _omit, ...rest } = o;
                return {
                  ...rest,
                  whiteboard_id: resNew.insertedId,
                  page_id: newPageId,
                  object_id: crypto.randomUUID(),
                  created_at: now,
                  updated_at: now,
                };
              })
            );
          }
        }
        return res.status(200).json({ id: String(resNew.insertedId), message: 'Whiteboard duplicated successfully.' });
      }

      // /whiteboards/:id/pages
      if (segments[2] === 'pages') {
        const pageId = segments[3];
        if (!pageId && method === 'GET') {
          const pages = await pagesCol.find({ whiteboard_id: wbOid }).sort({ order: 1 }).toArray();
          return res.status(200).json(pages.map(serializeDoc));
        }
        if (!pageId && method === 'POST') {
          const count = await pagesCol.countDocuments({ whiteboard_id: wbOid });
          const now = new Date();
          const doc = {
            whiteboard_id: wbOid,
            page_id: crypto.randomUUID(),
            name: String(body.name || `Page ${count + 1}`),
            order: count,
            background: String(body.background || 'white'),
            created_at: now,
            updated_at: now,
          };
          await pagesCol.insertOne(doc);
          return res.status(201).json(serializeDoc(doc));
        }
        if (pageId && segments.length === 4) {
          if (method === 'PUT') {
            const updates: Record<string, unknown> = { updated_at: new Date() };
            if (body.name !== undefined) updates.name = body.name;
            if (body.background !== undefined) updates.background = body.background;
            if (body.order !== undefined) updates.order = body.order;
            await pagesCol.updateOne({ whiteboard_id: wbOid, page_id: pageId }, { $set: updates });
            return res.status(200).json({ success: true });
          }
          if (method === 'DELETE') {
            const count = await pagesCol.countDocuments({ whiteboard_id: wbOid });
            if (count <= 1) return sendError(res, 400, 'Cannot delete the last page of a whiteboard.');
            await pagesCol.deleteOne({ whiteboard_id: wbOid, page_id: pageId });
            await objectsCol.deleteMany({ whiteboard_id: wbOid, page_id: pageId });
            return res.status(204).end();
          }
        }
        if (pageId && segments[4] === 'objects') {
          const objId = segments[5];
          if (!objId && method === 'POST') {
            const now = new Date();
            const doc = {
              object_id: String(body.object_id || crypto.randomUUID()),
              whiteboard_id: wbOid,
              page_id: pageId,
              type: body.type,
              x: body.x ?? 0,
              y: body.y ?? 0,
              width: body.width ?? 100,
              height: body.height ?? 100,
              rotation: body.rotation ?? 0,
              z_index: body.z_index ?? 0,
              content: body.content ?? {},
              style: body.style ?? {},
              author_id: currentUser._id,
              is_locked: false,
              created_at: now,
              updated_at: now,
            };
            await objectsCol.insertOne(doc);
            return res.status(201).json(serializeDoc(doc));
          }
          if (objId && method === 'PUT') {
            await objectsCol.updateOne(
              { whiteboard_id: wbOid, page_id: pageId, object_id: objId },
              { $set: { ...body, updated_at: new Date() } }
            );
            return res.status(200).json({ success: true });
          }
          if (objId && method === 'DELETE') {
            await objectsCol.deleteOne({ whiteboard_id: wbOid, page_id: pageId, object_id: objId });
            return res.status(204).end();
          }
        }
      }

      return sendError(res, 404, 'Whiteboard route not found.');
    }

    // ─── Classrooms (/api/v1/classrooms/*) ────────────────────────────────────
    if (segments[0] === 'classrooms') {
      const classrooms = await getCollection('classrooms');
      const membersCol = await getCollection('classroom_members');
      const sessionsCol = await getCollection('classroom_sessions');
      const usersCol = await getCollection('users');

      if (!segments[1] && method === 'GET') {
        if (isTeacherRole(currentUser.role)) {
          const list = await classrooms
            .find({ teacher_id: currentUser._id, is_archived: { $ne: true } })
            .sort({ created_at: -1 })
            .toArray();
          return res.status(200).json(list.map(serializeDoc));
        } else {
          const mems = await membersCol.find({ user_id: currentUser._id }).toArray();
          const ids = mems.map((m) => m.classroom_id);
          const list = await classrooms
            .find({ _id: { $in: ids }, is_archived: { $ne: true } })
            .sort({ created_at: -1 })
            .toArray();
          return res.status(200).json(list.map(serializeDoc));
        }
      }

      if (!segments[1] && method === 'POST') {
        if (!isTeacherRole(currentUser.role)) return sendError(res, 403, 'Teacher access required.');
        let code = generateClassroomCode();
        for (let i = 0; i < 10; i++) {
          if (!(await classrooms.findOne({ code }))) break;
          code = generateClassroomCode();
        }
        const now = new Date();
        const doc = {
          name: String(body.name || 'New Classroom'),
          subject: body.subject || null,
          grade: body.grade || null,
          section: body.section || null,
          description: body.description || null,
          teacher_id: currentUser._id,
          institution_id: currentUser.institution_id || null,
          code,
          is_archived: false,
          settings: {
            allow_student_drawing: false,
            allow_chat: true,
            allow_questions: true,
            require_approval_to_join: false,
          },
          created_at: now,
          updated_at: now,
        };
        const r = await classrooms.insertOne(doc);
        return res.status(201).json(serializeDoc({ ...doc, _id: r.insertedId }));
      }

      if (segments[1] === 'join' && method === 'POST') {
        const code = String(body.code || '').trim().toUpperCase();
        const cls = await classrooms.findOne({ code, is_archived: { $ne: true } });
        if (!cls) return sendError(res, 404, 'Invalid classroom code. Please check and try again.');
        if (String(cls.teacher_id) === String(currentUser._id)) {
          return sendError(res, 400, 'You are the teacher of this classroom.');
        }
        const existing = await membersCol.findOne({ classroom_id: cls._id, user_id: currentUser._id });
        if (existing) {
          return res.status(200).json({ message: 'Already a member.', classroom: serializeDoc(cls) });
        }
        await membersCol.insertOne({
          classroom_id: cls._id,
          user_id: currentUser._id,
          role: 'student',
          joined_at: new Date(),
          permissions: { can_draw: false, can_chat: true, can_ask_questions: true },
        });
        return res.status(200).json({ message: 'Successfully joined classroom.', classroom: serializeDoc(cls) });
      }

      const clsId = segments[1];
      if (!clsId || !isValidObjectId(clsId)) return sendError(res, 404, 'Classroom not found.');
      const clsOid = new ObjectId(clsId);
      const cls = await classrooms.findOne({ _id: clsOid });
      if (!cls) return sendError(res, 404, 'Classroom not found.');

      const isOwner = String(cls.teacher_id) === String(currentUser._id);
      if (segments.length === 2) {
        if (method === 'GET') {
          const isMember = await membersCol.findOne({ classroom_id: clsOid, user_id: currentUser._id });
          if (!isOwner && !isMember) return sendError(res, 403, 'Access denied.');
          const memberCount = await membersCol.countDocuments({ classroom_id: clsOid });
          return res.status(200).json({ ...serializeDoc(cls), member_count: memberCount });
        }
        if (method === 'PUT') {
          if (!isOwner) return sendError(res, 403, 'Access denied.');
          await classrooms.updateOne({ _id: clsOid }, { $set: { ...body, updated_at: new Date() } });
          return res.status(200).json({ success: true });
        }
      }

      if (segments[2] === 'members') {
        if (!isOwner) return sendError(res, 403, 'Access denied.');
        if (!segments[3] && method === 'GET') {
          const mems = await membersCol.find({ classroom_id: clsOid }).toArray();
          const out = [];
          for (const m of mems) {
            const u = await usersCol.findOne({ _id: m.user_id });
            if (u) {
              out.push({
                user_id: String(m.user_id),
                full_name: u.full_name,
                email: u.email,
                role: m.role,
                joined_at: m.joined_at instanceof Date ? m.joined_at.toISOString() : m.joined_at,
                permissions: m.permissions || {},
              });
            }
          }
          return res.status(200).json(out);
        }
        if (segments[3] && isValidObjectId(segments[3]) && method === 'DELETE') {
          await membersCol.deleteOne({ classroom_id: clsOid, user_id: new ObjectId(segments[3]) });
          return res.status(204).end();
        }
      }

      if (segments[2] === 'sessions') {
        if (!isOwner) return sendError(res, 403, 'Access denied.');
        if (!segments[3] && method === 'POST') {
          const now = new Date();
          await sessionsCol.updateMany(
            { classroom_id: clsOid, status: 'active' },
            { $set: { status: 'ended', ended_at: now } }
          );
          const sessionDoc = {
            classroom_id: clsOid,
            teacher_id: currentUser._id,
            whiteboard_id: body.whiteboard_id && isValidObjectId(String(body.whiteboard_id))
              ? new ObjectId(String(body.whiteboard_id))
              : null,
            status: 'active',
            settings: cls.settings || {},
            started_at: now,
            ended_at: null,
          };
          const r = await sessionsCol.insertOne(sessionDoc);
          return res.status(201).json(serializeDoc({ ...sessionDoc, _id: r.insertedId }));
        }
        if (segments[3] && isValidObjectId(segments[3]) && method === 'PUT') {
          const updates: Record<string, unknown> = { updated_at: new Date() };
          if (body.status === 'ended') {
            updates.status = 'ended';
            updates.ended_at = new Date();
          }
          if (body.settings) updates.settings = body.settings;
          await sessionsCol.updateOne({ _id: new ObjectId(segments[3]) }, { $set: updates });
          return res.status(200).json({ success: true });
        }
      }

      return sendError(res, 404, 'Classroom route not found.');
    }

    // ─── Lessons (/api/v1/lessons/*) ──────────────────────────────────────────
    if (segments[0] === 'lessons') {
      const lessons = await getCollection('lessons');
      if (!segments[1] && method === 'GET') {
        const query: Record<string, unknown> = { teacher_id: currentUser._id, is_deleted: { $ne: true } };
        if (req.query.subject) query.subject = String(req.query.subject);
        const list = await lessons.find(query).sort({ updated_at: -1 }).limit(100).toArray();
        return res.status(200).json(list.map(serializeDoc));
      }
      if (!segments[1] && method === 'POST') {
        const now = new Date();
        const doc = {
          title: String(body.title || 'Untitled Lesson'),
          subject: body.subject || null,
          grade: body.grade || null,
          chapter: body.chapter || null,
          topic: body.topic || null,
          teacher_id: currentUser._id,
          tags: Array.isArray(body.tags) ? body.tags : [],
          is_favorite: false,
          is_deleted: false,
          created_at: now,
          updated_at: now,
        };
        const r = await lessons.insertOne(doc);
        return res.status(201).json(serializeDoc({ ...doc, _id: r.insertedId }));
      }
      const id = segments[1];
      if (!id || !isValidObjectId(id)) return sendError(res, 404, 'Lesson not found.');
      const oid = new ObjectId(id);
      if (segments.length === 2 && method === 'GET') {
        const doc = await lessons.findOne({ _id: oid, is_deleted: { $ne: true } });
        if (!doc) return sendError(res, 404, 'Lesson not found.');
        return res.status(200).json(serializeDoc(doc));
      }
      if (segments.length === 2 && method === 'PUT') {
        await lessons.updateOne({ _id: oid, teacher_id: currentUser._id }, { $set: { ...body, updated_at: new Date() } });
        return res.status(200).json({ success: true });
      }
      if (segments.length === 2 && method === 'DELETE') {
        await lessons.updateOne({ _id: oid, teacher_id: currentUser._id }, { $set: { is_deleted: true, updated_at: new Date() } });
        return res.status(204).end();
      }
    }

    // ─── Templates (/api/v1/templates/*) ──────────────────────────────────────
    if (segments[0] === 'templates') {
      const templatesCol = await getCollection('templates');
      if (!segments[1] && method === 'GET') {
        const category = req.query.category ? String(req.query.category) : null;
        const builtins = BUILTIN_TEMPLATES.filter((t) => !category || t.category === category);
        const query: Record<string, unknown> = { teacher_id: currentUser._id };
        if (category) query.category = category;
        const custom = await templatesCol.find(query).sort({ created_at: -1 }).toArray();
        return res.status(200).json([...builtins, ...custom.map(serializeDoc)]);
      }
      if (!segments[1] && method === 'POST') {
        const doc = { ...body, teacher_id: currentUser._id, created_at: new Date() };
        const r = await templatesCol.insertOne(doc);
        return res.status(201).json({ id: String(r.insertedId), title: body.title });
      }
      if (segments[1] && method === 'GET') {
        const builtin = BUILTIN_TEMPLATES.find((t) => t.id === segments[1]);
        if (builtin) return res.status(200).json(builtin);
        if (!isValidObjectId(segments[1])) return sendError(res, 404, 'Template not found.');
        const doc = await templatesCol.findOne({ _id: new ObjectId(segments[1]) });
        if (!doc) return sendError(res, 404, 'Template not found.');
        return res.status(200).json(serializeDoc(doc));
      }
    }

    // ─── Assignments (/api/v1/assignments/*) ──────────────────────────────────
    if (segments[0] === 'assignments') {
      const assignmentsCol = await getCollection('assignments');
      const submissionsCol = await getCollection('assignment_submissions');
      if (!segments[1] && method === 'GET') {
        const query: Record<string, unknown> = {};
        if (isTeacherRole(currentUser.role)) query.teacher_id = currentUser._id;
        const list = await assignmentsCol.find(query).sort({ created_at: -1 }).limit(100).toArray();
        return res.status(200).json(list.map(serializeDoc));
      }
      if (!segments[1] && method === 'POST') {
        const now = new Date();
        const doc = { ...body, teacher_id: currentUser._id, created_at: now, updated_at: now };
        const r = await assignmentsCol.insertOne(doc);
        return res.status(201).json(serializeDoc({ ...doc, _id: r.insertedId }));
      }
      if (segments[1] && isValidObjectId(segments[1]) && segments[2] === 'submit' && method === 'POST') {
        const now = new Date();
        await submissionsCol.updateOne(
          { assignment_id: new ObjectId(segments[1]), student_id: currentUser._id },
          { $set: { ...body, submitted_at: now } },
          { upsert: true }
        );
        return res.status(201).json({ success: true, submitted_at: now.toISOString() });
      }
    }

    // ─── AI Assistant (/api/v1/ai/*) ──────────────────────────────────────────
    if (segments[0] === 'ai' && method === 'POST') {
      const geminiKey = process.env.GEMINI_API_KEY;
      const groqKey = process.env.GROQ_API_KEY;
      const openrouterKey = process.env.OPENROUTER_API_KEY;

      if (!geminiKey && !groqKey && !openrouterKey) {
        return sendError(
          res,
          503,
          'No AI provider configured. Set GEMINI_API_KEY, GROQ_API_KEY, or OPENROUTER_API_KEY in Vercel Environment Variables.'
        );
      }

      const subject = String(body.subject || 'General');
      const grade = String(body.grade || 'Class 8');
      const language = String(body.language || 'English');
      const prompt = String(body.prompt || '');
      const system = `You are Rekha's teaching assistant for ${subject} (${grade}). Respond clearly in ${language} for classroom instruction.`;

      if (geminiKey) {
        const r = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: `${system}\n\n${prompt}` }] }] }),
          }
        );
        const data = (await r.json()) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
        const content = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
        return res.status(200).json({ content, provider: 'gemini' });
      }

      if (groqKey) {
        const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${groqKey}` },
          body: JSON.stringify({
            model: 'llama-3.1-8b-instant',
            messages: [
              { role: 'system', content: system },
              { role: 'user', content: prompt },
            ],
          }),
        });
        const data = (await r.json()) as { choices?: Array<{ message?: { content?: string } }> };
        return res.status(200).json({ content: data.choices?.[0]?.message?.content || '', provider: 'groq' });
      }

      const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openrouterKey}` },
        body: JSON.stringify({
          model: 'meta-llama/llama-3.1-8b-instruct:free',
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: prompt },
          ],
        }),
      });
      const data = (await r.json()) as { choices?: Array<{ message?: { content?: string } }> };
      return res.status(200).json({ content: data.choices?.[0]?.message?.content || '', provider: 'openrouter' });
    }

    // ─── Live Sessions (/api/v1/sessions/:sessionId/*) ──────────────────────
    if (segments[0] === 'sessions' && segments[1]) {
      const sessionId = segments[1];
      const sub = segments[2];
      const attendanceCol = await getCollection('session_attendance');
      const chatCol = await getCollection('session_chat');
      const signalCol = await getCollection('session_signals');
      const canvasCol = await getCollection('session_canvas');
      const sessionsCol = await getCollection('classroom_sessions');

      if (sub === 'presence' && method === 'POST') {
        const now = new Date();
        const action = String(body.action || 'heartbeat');
        const status = action === 'leave' ? 'left' : 'watching';
        const setFields: Record<string, unknown> = {
          user_name: currentUser.full_name || currentUser.email || 'Participant',
          role: currentUser.role || 'student',
          status,
          last_seen_at: now,
        };
        if (typeof body.hand_raised === 'boolean') setFields.hand_raised = body.hand_raised;
        if (typeof body.mic_enabled === 'boolean') setFields.mic_enabled = body.mic_enabled;
        if (typeof body.is_speaking === 'boolean') setFields.is_speaking = body.is_speaking;

        await attendanceCol.updateOne(
          { session_id: sessionId, user_id: String(currentUser._id) },
          {
            $set: setFields,
            $setOnInsert: {
              session_id: sessionId,
              user_id: String(currentUser._id),
              joined_at: now,
            },
          },
          { upsert: true }
        );
        return res.status(200).json({ ok: true });
      }

      if (sub === 'canvas' && method === 'POST') {
        await canvasCol.updateOne(
          { session_id: sessionId },
          {
            $set: {
              session_id: sessionId,
              page_id: body.page_id ?? null,
              objects: Array.isArray(body.objects) ? body.objects : [],
              updated_at: new Date(),
            },
          },
          { upsert: true }
        );
        return res.status(200).json({ ok: true });
      }

      if (sub === 'chat' && method === 'POST') {
        const text = String(body.message || '').trim();
        if (!text) return sendError(res, 400, 'Message cannot be empty.');
        const doc = {
          session_id: sessionId,
          user_id: String(currentUser._id),
          user_name: currentUser.full_name || currentUser.email || 'User',
          role: currentUser.role || 'student',
          message: text.slice(0, 1000),
          created_at: new Date(),
        };
        const r = await chatCol.insertOne(doc);
        return res.status(201).json(serializeDoc({ ...doc, _id: r.insertedId }));
      }

      if (sub === 'signal' && method === 'POST') {
        const doc = {
          session_id: sessionId,
          from_user_id: String(currentUser._id),
          from_user_name: currentUser.full_name || currentUser.email || 'User',
          to_user_id: String(body.to_user_id || 'teacher'),
          kind: String(body.kind || ''),
          payload: body.payload ?? null,
          created_at: new Date(),
        };
        await signalCol.insertOne(doc);
        return res.status(201).json({ ok: true });
      }

      if (sub === 'end' && method === 'POST') {
        if (isValidObjectId(sessionId)) {
          await sessionsCol.updateOne(
            { _id: new ObjectId(sessionId) },
            { $set: { status: 'ended', ended_at: new Date() } }
          );
        }
        await canvasCol.updateOne(
          { session_id: sessionId },
          { $set: { ended: true, updated_at: new Date() } },
          { upsert: true }
        );
        return res.status(200).json({ ok: true });
      }

      if (sub === 'state' && method === 'GET') {
        const now = Date.now();
        const activeCutoff = new Date(now - 20_000);
        const allAttendance = await attendanceCol
          .find({ session_id: sessionId })
          .sort({ joined_at: 1 })
          .toArray();

        const attendance = allAttendance.map((a) => {
          const lastSeen = a.last_seen_at ? new Date(a.last_seen_at).getTime() : 0;
          const isWatching = a.status === 'watching' && lastSeen >= activeCutoff.getTime();
          return {
            user_id: a.user_id,
            user_name: a.user_name,
            role: a.role,
            status: isWatching ? 'watching' : 'left',
            is_watching: isWatching,
            hand_raised: Boolean(a.hand_raised),
            mic_enabled: Boolean(a.mic_enabled),
            is_speaking: Boolean(a.is_speaking),
            joined_at: a.joined_at,
            last_seen_at: a.last_seen_at,
          };
        });

        const watchingStudents = attendance.filter((a) => a.is_watching && a.role === 'student');
        const watchingCount = attendance.filter((a) => a.is_watching).length;

        const sinceChat = req.query.since_chat ? new Date(String(req.query.since_chat)) : null;
        const chatQuery: Record<string, unknown> = { session_id: sessionId };
        if (sinceChat && !Number.isNaN(sinceChat.getTime())) {
          chatQuery.created_at = { $gt: sinceChat };
        }
        const chatDocs = await chatCol
          .find(chatQuery)
          .sort({ created_at: 1 })
          .limit(100)
          .toArray();

        const sinceSignal = req.query.since_signal ? new Date(String(req.query.since_signal)) : null;
        const targetIds = [String(currentUser._id)];
        if (currentUser.role !== 'student') targetIds.push('teacher');
        const signalQuery: Record<string, unknown> = {
          session_id: sessionId,
          to_user_id: { $in: targetIds },
        };
        if (sinceSignal && !Number.isNaN(sinceSignal.getTime())) {
          signalQuery.created_at = { $gt: sinceSignal };
        }
        const signalDocs = await signalCol
          .find(signalQuery)
          .sort({ created_at: 1 })
          .limit(100)
          .toArray();

        const canvasDoc = await canvasCol.findOne({ session_id: sessionId });
        let sessionStatus = canvasDoc?.ended ? 'ended' : 'active';
        if (isValidObjectId(sessionId)) {
          const sess = await sessionsCol.findOne({ _id: new ObjectId(sessionId) });
          if (sess?.status === 'ended') sessionStatus = 'ended';
        }

        return res.status(200).json({
          watching_count: watchingCount,
          watching_students_count: watchingStudents.length,
          attendance,
          chat: chatDocs.map(serializeDoc),
          signals: signalDocs.map(serializeDoc),
          canvas: canvasDoc
            ? { page_id: canvasDoc.page_id, objects: canvasDoc.objects || [] }
            : null,
          session_status: sessionStatus,
          server_time: new Date().toISOString(),
        });
      }
    }

    return sendError(res, 404, 'API endpoint not found.');
  } catch (err) {
    console.error('[Rekha Vercel API Error]', err);
    const message = err instanceof Error ? err.message : 'Internal server error';
    return sendError(res, 500, message);
  }
}
