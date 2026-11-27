const returnService = require('../services/returnService');

async function listReturns(req, res) {
  const result = await returnService.listReturnRequests(req.validatedQuery);
  return res.status(200).json(result);
}

async function getReturnById(req, res) {
  const data = await returnService.getReturnRequestById(req.validatedParams.id);
  return res.status(200).json({ data });
}

async function createReturn(req, res) {
  const data = await returnService.createReturnRequest(req.validatedBody);
  return res.status(201).json({ data });
}

async function updateReturn(req, res) {
  const data = await returnService.updateReturnRequest(
    req.validatedParams.id,
    req.validatedBody
  );
  return res.status(200).json({ data });
}

async function transitionStatus(req, res) {
  const data = await returnService.transitionReturnStatus(
    req.validatedParams.id,
    req.validatedBody
  );
  return res.status(200).json({ data });
}

async function removeReturn(req, res) {
  const data = await returnService.removeReturnRequest(req.validatedParams.id);
  return res.status(200).json({ data });
}

async function addNote(req, res) {
  const data = await returnService.addNoteToRequest(
    req.validatedParams.id,
    req.validatedBody
  );
  return res.status(201).json({ data });
}

module.exports = {
  listReturns,
  getReturnById,
  createReturn,
  updateReturn,
  transitionStatus,
  removeReturn,
  addNote,
};