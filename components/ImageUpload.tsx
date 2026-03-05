import React, { useCallback } from 'react';
import { Upload, X, Image as ImageIcon } from 'lucide-react';
import { UploadedImage } from '../types';

interface ImageUploadProps {
  label: string;
  description?: string;
  images: UploadedImage[];
  onImagesChange: (images: UploadedImage[]) => void;
  multiple?: boolean;
  maxFiles?: number;
}

export const ImageUpload: React.FC<ImageUploadProps> = ({
  label,
  description,
  images,
  onImagesChange,
  multiple = false,
  maxFiles = 5,
}) => {
  const handleFileChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const files = event.target.files;
      if (!files || files.length === 0) return;

      const newImages: UploadedImage[] = [];
      const fileList: File[] = Array.from(files);

      const availableSlots = maxFiles - images.length;
      
      let filesToProcess: File[] = [];
      if (multiple) {
        filesToProcess = fileList.slice(0, availableSlots);
      } else if (fileList.length > 0) {
        filesToProcess = [fileList[0]];
      }

      for (const file of filesToProcess) {
        if (!file.type.startsWith('image/')) continue;

        const base64 = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const result = reader.result as string;
            const base64Data = result.split(',')[1];
            resolve(base64Data);
          };
          reader.readAsDataURL(file);
        });

        newImages.push({
          file,
          preview: URL.createObjectURL(file),
          base64,
          mimeType: file.type,
        });
      }

      if (multiple) {
        onImagesChange([...images, ...newImages]);
      } else {
        onImagesChange(newImages);
      }

      event.target.value = '';
    },
    [images, multiple, maxFiles, onImagesChange]
  );

  const removeImage = (index: number) => {
    const newImages = [...images];
    newImages.splice(index, 1);
    onImagesChange(newImages);
  };

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-baseline">
        <label className="block text-sm font-medium text-gray-700">{label}</label>
        {multiple && (
          <span className="text-xs text-gray-400">
            {images.length}/{maxFiles}
          </span>
        )}
      </div>
      {description && <p className="text-xs text-gray-500 mb-2">{description}</p>}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {images.map((img, idx) => (
          <div key={idx} className="relative group aspect-square rounded-lg overflow-hidden border border-gray-200 bg-gray-50">
            <img
              src={img.preview}
              alt="preview"
              className="w-full h-full object-cover"
            />
            <button
              onClick={() => removeImage(idx)}
              className="absolute top-1 left-1 bg-white/90 p-1 rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity hover:text-red-500"
              title="حذف"
            >
              <X size={14} />
            </button>
          </div>
        ))}

        {(!multiple && images.length >= 1) ? null : (
           <label className="flex flex-col items-center justify-center aspect-square rounded-lg border-2 border-dashed border-gray-300 hover:border-indigo-500 hover:bg-indigo-50 transition-colors cursor-pointer">
           <input
             type="file"
             className="hidden"
             accept="image/*"
             multiple={multiple}
             onChange={handleFileChange}
             disabled={multiple && images.length >= maxFiles}
           />
           <div className="flex flex-col items-center text-center p-2">
             <Upload className="w-6 h-6 text-gray-400 mb-2" />
             <span className="text-xs text-gray-500">
               {multiple ? 'إضافة صور' : 'رفع صورة'}
             </span>
           </div>
         </label>
        )}
      </div>
    </div>
  );
};