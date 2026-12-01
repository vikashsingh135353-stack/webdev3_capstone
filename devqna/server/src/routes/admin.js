import { Router } from 'express';
import { ROLES } from '../config.js';
import { User } from '../models/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { HttpError } from '../utils/http.js';
import { requireId } from '../utils/validate.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));

router.get('/users', async (req, res) => {
  const users = await User.find().sort({ createdAt: 1 }).limit(500);
  res.json({ users: users.map((u) => u.toPublic({ withEmail: true })) });
});

router.patch('/users/:id/role', async (req, res) => {
  const id = requireId(req.params.id, 'user');
  const role = req.body?.role;
  if (!ROLES.includes(role)) throw new HttpError(400, `Role must be one of: ${ROLES.join(', ')}.`);
  // Stops the last admin from locking everyone out.
  if (id === req.user.id) throw new HttpError(400, 'You cannot change your own role.');
  const user = await User.findByIdAndUpdate(id, { role }, { returnDocument: 'after' });
  if (!user) throw new HttpError(404, 'That user does not exist.');
  res.json({ user: user.toPublic({ withEmail: true }) });
});

export default router;
