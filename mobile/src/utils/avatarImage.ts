import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

const SIZE = 512;

/**
 * Shrinks a picked photo to a 512px JPEG before upload. iPhone photos can be HEIC/HEIF and
 * several MB, which the server rejects (5 MB limit) or which time out on a slow connection.
 */
export async function prepareAvatar(uri: string, width?: number, height?: number) {
  const context = ImageManipulator.manipulate(uri);
  const longest = Math.max(width ?? 0, height ?? 0);
  if (!longest || longest > SIZE) {
    if ((width ?? 0) >= (height ?? 0)) context.resize({ width: SIZE, height: null });
    else context.resize({ width: null, height: SIZE });
  }
  const image = await context.renderAsync();
  const result = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });
  return { uri: result.uri, mimeType: 'image/jpeg', fileName: 'avatar.jpg' };
}
