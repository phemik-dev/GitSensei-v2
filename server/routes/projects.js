/**
 * Project routes — CRUD, members, repo assignment.
 */

const { Router } = require('express');
const { param, body } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const projectService = require('../services/projectService');

const router = Router();

const validateId = [param('id').isUUID().withMessage('Invalid project ID format'), validate];

const validateUserId = [
  param('id').isUUID().withMessage('Invalid project ID format'),
  param('userId').isUUID().withMessage('Invalid user ID format'),
  validate,
];

const validateCreate = [
  body('name').trim().notEmpty().withMessage('Project name is required'),
  validate,
];

// ── GET /api/projects ────────────────────────────────────
router.get('/', authenticate, async (req, res) => {
  const projects = await projectService.list(req.user.id, req.user.role);
  res.json({ projects, count: projects.length });
});

// ── POST /api/projects ───────────────────────────────────
router.post('/', authenticate, validateCreate, async (req, res) => {
  const { name, description, tech_stack } = req.body;
  const project = await projectService.create(name, description, tech_stack, req.user.id);
  res.status(201).json({ project });
});

// ── GET /api/projects/:id ────────────────────────────────
router.get('/:id', authenticate, validateId, async (req, res) => {
  const project = await projectService.getById(req.params.id);
  res.json({ project });
});

// ── PUT /api/projects/:id ────────────────────────────────
router.put('/:id', authenticate, validateId, async (req, res) => {
  const { name, description, status, tech_stack } = req.body;
  const project = await projectService.update(req.params.id, {
    name,
    description,
    status,
    tech_stack,
  });
  res.json({ project });
});

// ── POST /api/projects/:id/members ───────────────────────
router.post(
  '/:id/members',
  authenticate,
  [
    param('id').isUUID().withMessage('Invalid project ID format'),
    body('user_id').isUUID().withMessage('Valid user_id is required'),
    validate,
  ],
  async (req, res) => {
    const { user_id, role } = req.body;
    const member = await projectService.addMember(req.params.id, user_id, role);
    res.status(201).json({ member });
  },
);

// ── DELETE /api/projects/:id/members/:userId ─────────────
router.delete('/:id/members/:userId', authenticate, validateUserId, async (req, res) => {
  await projectService.removeMember(req.params.id, req.params.userId);
  res.json({ message: 'Member removed' });
});

module.exports = router;
