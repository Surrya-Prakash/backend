import fs from 'fs/promises';

export const moveFile = async (sourcePath, destPath) => {
  try {
    await fs.rename(sourcePath, destPath);
  } catch (error) {
    // If rename fails (different partitions), copy and delete
    await fs.copyFile(sourcePath, destPath);
    await fs.unlink(sourcePath);
  }
};

export const deleteFile = async (filepath) => {
  try {
    await fs.unlink(filepath);
  } catch (error) {
    console.error('Error deleting file:', error);
  }
};
