import { FigureSize } from "./figure";
import { Image } from "./image";

type FilePath = string;

export interface FileStore {
  upload(file: File): Promise<FilePath>;

  delete(filePath: FilePath): Promise<void>;

  getFile(filePath: FilePath): Promise<File | Blob>;
}

export interface ImageProviderInterface {
  requestImage(): Promise<Image>;
  uploadFile(file: File | Blob): Promise<Image>;
  getImageOriginalSize(path: string): Promise<FigureSize>;
}
