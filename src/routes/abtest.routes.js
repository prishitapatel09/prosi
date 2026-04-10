const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createABTest, stopABTest } = require('../validators/abtest.validator');
const abTestService = require('../services/abtest.service');
const ApiResponse = require('../utils/apiResponse');
const { ROLES } = require('../utils/constants');

router.use(authenticate, authorize(ROLES.ADMIN));

router.get('/', async (req, res, next) => {
  try {
    const tests = await abTestService.list();
    ApiResponse.success(res, tests);
  } catch (err) {
    next(err);
  }
});

router.post('/', validate(createABTest), async (req, res, next) => {
  try {
    const test = await abTestService.create(req.body);
    ApiResponse.created(res, test);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const test = await abTestService.getById(req.params.id);
    ApiResponse.success(res, test);
  } catch (err) {
    next(err);
  }
});

router.get('/:id/results', async (req, res, next) => {
  try {
    const results = await abTestService.getResults(req.params.id);
    ApiResponse.success(res, results);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/start', async (req, res, next) => {
  try {
    const test = await abTestService.start(req.params.id);
    ApiResponse.success(res, test, 'Test started');
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/stop', validate(stopABTest), async (req, res, next) => {
  try {
    const test = await abTestService.stop(req.params.id, req.body.winnerVariant);
    ApiResponse.success(res, test, 'Test stopped');
  } catch (err) {
    next(err);
  }
});

module.exports = router;
