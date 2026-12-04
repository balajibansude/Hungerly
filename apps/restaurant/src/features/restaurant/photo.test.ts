import { photoFileName, photoMimeType } from './photo';

describe('menu photo upload helpers', () => {
  it('trusts the picker type only when it is an accepted image type', () => {
    expect(photoMimeType('dish.png', 'image/webp')).toBe('image/webp');
    expect(photoMimeType('dish.png', 'image/heic')).toBe('image/png');
    expect(photoMimeType('dish.WEBP')).toBe('image/webp');
    expect(photoMimeType(null)).toBe('image/jpeg');
  });

  it('names unnamed photos after their type', () => {
    expect(photoFileName(null, 'image/png')).toBe('photo.png');
    expect(photoFileName(undefined, 'image/jpeg')).toBe('photo.jpg');
    expect(photoFileName('thali.jpg', 'image/png')).toBe('thali.jpg');
  });
});
