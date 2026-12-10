import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

export interface SelectedPhoto {
  base64: string;
  mime: string;
  previewUri: string;
}

export async function pickAndPreparePhoto(): Promise<SelectedPhoto | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Photo access is needed to choose a profile picture.');
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.9,
    exif: false,
  });

  if (result.canceled || !result.assets[0]) {
    return null;
  }

  const asset = result.assets[0];
  const context = ImageManipulator.manipulate(asset.uri, {
    maxWidth: 1200,
    maxHeight: 1200,
  });
  context.resize({ width: 320 });
  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({
    base64: true,
    compress: 0.62,
    format: SaveFormat.JPEG,
  });

  if (!saved.base64) {
    throw new Error('That photo could not be prepared. Try another one.');
  }

  return {
    base64: saved.base64,
    mime: 'image/jpeg',
    previewUri: saved.uri,
  };
}
