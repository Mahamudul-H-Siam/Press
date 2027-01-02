import { audit, only } from '../auth.js';
import { Oops } from '../errors.js';
import { listApplications } from '../queries.js';
import { obj } from '../schema.js';

export default async function admin(app) {
  const { db } = app;
  app.addHook('preHandler', only('admin'));

  app.get('/api/admin/applications', () => listApplications(db));

  app.post('/api/admin/applications/:id/decision', {
    schema: { params: obj({ id: { type: 'integer', minimum: 1, maximum: Number.MAX_SAFE_INTEGER } }), body: obj({ status: { enum: ['ok', 'no'] } }) },
  }, async (req) => {
    const ok = req.body.status === 'ok';
    await db.tx(async (t) => {
      const [a] = await t.query(
        `update applications set status = $1::application_status, decided_by = $2, decided_at = now() where id = $3 and status = 'wait'
         returning kind::text as kind, company_id, press_id, target_tier`, [req.body.status, req.viewer.userId, req.params.id]);
      if (!a) throw new Oops(409, 'already_decided');
      const status = ok ? 'approved' : 'rejected';
      if (a.kind === 'company_signup') await t.query('update companies set status = $1::org_status where id = $2', [status, a.company_id]);
      if (a.kind === 'press_signup') await t.query('update presses set status = $1::org_status where id = $2', [status, a.press_id]);
      if (a.kind === 'press_upgrade' && ok) await t.query('update presses set tier = $1 where id = $2', [a.target_tier, a.press_id]);
      await audit(t, req.viewer.userId, 'application.decide', 'application', req.params.id, { status: req.body.status, kind: a.kind });
    });
    return listApplications(db);
  });
}
