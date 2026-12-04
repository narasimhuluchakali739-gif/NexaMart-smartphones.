import { Router } from 'express';
import { prisma } from '../config/prisma';
import { ApiError } from '../middleware/errors';
import { addressSchema } from '../validators';

export const accountRouter = Router();

accountRouter.get('/addresses', async (req, res) => {
  const addresses = await prisma.userAddress.findMany({ where: { userId: req.user!.id }, orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }] });
  res.json({ addresses });
});

accountRouter.post('/addresses', async (req, res) => {
  const input = addressSchema.parse(req.body);
  const address = await prisma.$transaction(async (transaction) => {
    if (input.isDefault) await transaction.userAddress.updateMany({ where: { userId: req.user!.id }, data: { isDefault: false } });
    const hasAddress = await transaction.userAddress.count({ where: { userId: req.user!.id } });
    return transaction.userAddress.create({ data: { ...input, userId: req.user!.id, isDefault: input.isDefault || hasAddress === 0 } });
  });
  res.status(201).json({ address });
});

accountRouter.patch('/addresses/:id/default', async (req, res) => {
  const ownedAddress = await prisma.userAddress.findFirst({ where: { id: req.params.id, userId: req.user!.id }, select: { id: true } });
  if (!ownedAddress) throw new ApiError(404, 'ADDRESS_NOT_FOUND', 'This saved address was not found.');
  await prisma.$transaction([
    prisma.userAddress.updateMany({ where: { userId: req.user!.id }, data: { isDefault: false } }),
    prisma.userAddress.update({ where: { id: ownedAddress.id }, data: { isDefault: true } }),
  ]);
  res.json({ ok: true });
});

accountRouter.delete('/addresses/:id', async (req, res) => {
  const deleted = await prisma.userAddress.deleteMany({ where: { id: req.params.id, userId: req.user!.id } });
  if (!deleted.count) throw new ApiError(404, 'ADDRESS_NOT_FOUND', 'This saved address was not found.');
  res.json({ ok: true });
});
