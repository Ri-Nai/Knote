import path from 'path';

const getParentFolderPaths = (dirs: string[]) => [...new Set(dirs.map((dir) => path.dirname(dir)))];

export default getParentFolderPaths;
