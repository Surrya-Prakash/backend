import { getIO } from '../config/socket.js';

export const emitToUser = (userId, event, data) => {
  try {
    const io = getIO();
    io.to(userId.toString()).emit(event, data);
  } catch (error) {
    console.error('Socket emit error:', error);
  }
};

export const emitToOrganization = (orgId, event, data) => {
  try {
    const io = getIO();
    io.to(`org_${orgId}`).emit(event, data);
  } catch (error) {
    console.error('Socket emit error:', error);
  }
};
