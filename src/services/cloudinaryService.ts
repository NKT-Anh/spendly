import { CLOUDINARY_CONFIG } from '../constants/config';

const CLOUDINARY_UPLOAD_BASE_URL = 'https://api.cloudinary.com/v1_1';
const DEV_LOG = __DEV__;

const debugLog = (...args: unknown[]) => {
  if (DEV_LOG) {
    console.log(...args);
  }
};

const debugWarn = (...args: unknown[]) => {
  if (DEV_LOG) {
    console.warn(...args);
  }
};

export const uploadImageToCloudinary = async (
  imageUri: string,
  folder = 'spendly/receipts'
): Promise<string> => {
  if (!CLOUDINARY_CONFIG.cloudName || !CLOUDINARY_CONFIG.uploadPreset) {
    throw new Error('Thiếu cấu hình Cloudinary. Kiểm tra biến môi trường EXPO_PUBLIC_CLOUDINARY_*');
  }

  const fileName = `receipt-${Date.now()}.jpg`;
  const formData = new FormData();

  debugLog(`[Cloudinary] 🔵 Bắt đầu upload ảnh: ${fileName}`);
  debugLog(`[Cloudinary] 📍 Thư mục: ${folder}`);
  debugLog(`[Cloudinary] 🖼️ URI gốc: ${imageUri}`);

  formData.append('file', {
    uri: imageUri,
    type: 'image/jpeg',
    name: fileName,
  } as unknown as Blob);
  formData.append('upload_preset', CLOUDINARY_CONFIG.uploadPreset);
  formData.append('folder', folder);

  try {
    debugLog(`[Cloudinary] 📤 Đang gửi tới Cloudinary...`);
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
      debugWarn(`[Cloudinary] 📋 Chi tiết lỗi:`, result.error);
      throw new Error(message);
    }

    const secureUrl = result.secure_url as string;
    debugLog(`[Cloudinary] ✅ Upload thành công!`);
    debugLog(`[Cloudinary] 🔗 URL ảnh: ${secureUrl}`);
    debugLog(`[Cloudinary] 📊 Kích thước: ${result.bytes} bytes`);
    debugLog(`[Cloudinary] 🎥 Phiên bản: ${result.version}`);
    debugLog(`[Cloudinary] 🏷️ Public ID: ${result.public_id}`);

    return secureUrl;
  } catch (error) {
    console.error(`[Cloudinary] ❌ Lỗi kết nối hoặc xử lý:`, error);
    throw error;
  }
};
