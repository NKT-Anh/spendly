import { CLOUDINARY_CONFIG } from '../constants/config';

const CLOUDINARY_UPLOAD_BASE_URL = 'https://api.cloudinary.com/v1_1';

export const uploadImageToCloudinary = async (
  imageUri: string,
  folder = 'spendly/receipts'
): Promise<string> => {
  if (!CLOUDINARY_CONFIG.cloudName || !CLOUDINARY_CONFIG.uploadPreset) {
    throw new Error('Thiếu cấu hình Cloudinary. Kiểm tra biến môi trường EXPO_PUBLIC_CLOUDINARY_*');
  }

  const fileName = `receipt-${Date.now()}.jpg`;
  const formData = new FormData();

  console.log(`[Cloudinary] 🔵 Bắt đầu upload ảnh: ${fileName}`);
  console.log(`[Cloudinary] 📍 Thư mục: ${folder}`);
  console.log(`[Cloudinary] 🖼️ URI gốc: ${imageUri}`);

  formData.append('file', {
    uri: imageUri,
    type: 'image/jpeg',
    name: fileName,
  } as unknown as Blob);
  formData.append('upload_preset', CLOUDINARY_CONFIG.uploadPreset);
  formData.append('folder', folder);

  try {
    console.log(`[Cloudinary] 📤 Đang gửi tới Cloudinary...`);
    const response = await fetch(
      `${CLOUDINARY_UPLOAD_BASE_URL}/${CLOUDINARY_CONFIG.cloudName}/image/upload`,
      {
        method: 'POST',
        body: formData,
      }
    );

    const result = await response.json();
    if (!response.ok) {
      const message = result?.error?.message || 'Upload Cloudinary thất bại';
      console.error(`[Cloudinary] ❌ Lỗi upload:`, message);
      console.error(`[Cloudinary] 📋 Chi tiết lỗi:`, result.error);
      throw new Error(message);
    }

    const secureUrl = result.secure_url as string;
    console.log(`[Cloudinary] ✅ Upload thành công!`);
    console.log(`[Cloudinary] 🔗 URL ảnh: ${secureUrl}`);
    console.log(`[Cloudinary] 📊 Kích thước: ${result.bytes} bytes`);
    console.log(`[Cloudinary] 🎥 Phiên bản: ${result.version}`);
    console.log(`[Cloudinary] 🏷️ Public ID: ${result.public_id}`);

    return secureUrl;
  } catch (error) {
    console.error(`[Cloudinary] ❌ Lỗi kết nối hoặc xử lý:`, error);
    throw error;
  }
};
