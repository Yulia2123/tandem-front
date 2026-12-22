
'use client';

import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Image from 'next/image';

import css from './TravellerInfo.module.css';
import { getCurrentUser, updateAvatar } from '@/lib/api/users';
import { useAuthStore } from '@/lib/store/authStore';
import type { User } from '@/types/user';
import type { ChangeEvent } from 'react';

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export default function TravellerInfo() {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const setAvatarUrl = useAuthStore((state) => state.setAvatarUrl);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState('');

  const { data, isError } = useQuery<User>({
    queryKey: ['user'],
    queryFn: getCurrentUser,
  });

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const mutation = useMutation({
    mutationFn: updateAvatar,

    onSuccess: ({ avatarUrl }) => {
      queryClient.setQueryData<User>(['user'], (oldUser) =>
        oldUser ? { ...oldUser, avatarUrl } : oldUser,
      );

      setAvatarUrl(avatarUrl);

      setSelectedFile(null);
      setPreviewUrl(null);
      setError('');

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    },

    onError: () => {
      setError('Не вдалося оновити фотографію. Спробуйте ще раз.');
    },
  });

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setError('');

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Оберіть JPG, PNG, WEBP або GIF.');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError('Максимальний розмір фотографії — 5 MB.');
      event.target.value = '';
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleCancel = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setError('');

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  if (!data || isError) {
    return (
      <p className={css.errorMessage} role="alert">
        Помилка завантаження інформації про користувача.
      </p>
    );
  }
  const avatarSrc = previewUrl ?? data.avatarUrl;

  return (
    <div className={css.profileAbout}>
      <div>
        <button
          type="button"
          className={css.profileAboutAvatar}
          onClick={() => {
            console.log('Avatar clicked');
            fileInputRef.current?.click();
          }}
          aria-label="Змінити фотографію профілю"
          disabled={mutation.isPending}
        >
          {avatarSrc ? (
            <Image
              src={avatarSrc}
              alt="Аватар користувача"
              fill
              sizes="(min-width: 768px) 145px, 113px"
              className={css.profileAboutAvatarImg}
              unoptimized={!!previewUrl}
            />
          ) : (
            <span className={css.avatarPlaceholder}>
              {data.name?.trim().charAt(0).toUpperCase() || '?'}
            </span>
          )}
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={handleFileChange}
          hidden
        />

        <p className={css.avatarHint}>Натисніть на фото, щоб змінити</p>

        {selectedFile && (
          <div className={css.avatarEditActions}>
            <button
              type="button"
              className={css.avatarSaveButton}
              onClick={() => mutation.mutate(selectedFile)}
              disabled={mutation.isPending}
            >
              {mutation.isPending ? 'Збереження...' : 'Зберегти'}
            </button>

            <button
              type="button"
              className={css.avatarCancelButton}
              onClick={handleCancel}
              disabled={mutation.isPending}
            >
              Скасувати
            </button>
          </div>
        )}

        {error && (
          <p className={css.avatarEditError} role="alert">
            {error}
          </p>
        )}
      </div>

      <div className={css.profileAboutWrapper}>
        <h3 className={css.name}>{data.name}</h3>
        <p className={css.meta}>Статей: {data.articlesAmount}</p>
      </div>
    </div>
  );
}
