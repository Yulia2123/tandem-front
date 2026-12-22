'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, ReactNode } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { updateAvatar } from '@/lib/api/users';
import { useAuthStore } from '@/lib/store/authStore';
import styles from './TravellerInfo.module.css';

interface TravellerInfoUser {
  _id?: string;
  name: string;
  avatarUrl?: string;
  articlesAmount?: number;
}

interface TravellerInfoProps {
  user: TravellerInfoUser;
  variant?: 'card' | 'profile';
  isPriority?: boolean;
  className?: string;
  children?: ReactNode;
  editable?: boolean;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export default function TravellerInfo({
  user,
  variant = 'profile',
  isPriority = false,
  className = '',
  children,
  editable = false,
}: TravellerInfoProps) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const setAvatarUrl = useAuthStore((state) => state.setAvatarUrl);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState('');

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
      queryClient.setQueryData(
        ['current-user'],
        (oldUser: TravellerInfoUser | undefined) =>
          oldUser ? { ...oldUser, avatarUrl } : oldUser,
      );

      queryClient.setQueryData(
        ['user'],
        (oldUser: TravellerInfoUser | undefined) =>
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

  const avatarSrc = previewUrl ?? user.avatarUrl;

  const avatarContent = avatarSrc ? (
    <Image
      className={styles.avatar}
      src={avatarSrc}
      alt={`Аватар ${user.name}`}
      width={96}
      height={96}
      priority={isPriority}
      unoptimized={!!previewUrl}
    />
  ) : (
    <div className={styles.avatarPlaceholder} aria-hidden="true">
      {user.name.charAt(0).toUpperCase()}
    </div>
  );

  return (
    <div className={`${styles.wrapper} ${styles[variant]} ${className}`}>
      <div className={styles.avatarWrapper}>
        {editable ? (
          <button
            type="button"
            className={styles.avatarButton}
            onClick={() => fileInputRef.current?.click()}
            aria-label="Змінити фотографію профілю"
            disabled={mutation.isPending}
          >
            {avatarContent}

            <span className={styles.avatarOverlay}>
              <span className={styles.cameraIcon}>📷</span>
            </span>
          </button>
        ) : (
          avatarContent
        )}
      </div>

      {editable && (
        <>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleFileChange}
            hidden
          />

          {selectedFile && (
            <div className={styles.avatarEditActions}>
              <button
                type="button"
                onClick={() => mutation.mutate(selectedFile)}
                disabled={mutation.isPending}
              >
                {mutation.isPending ? 'Збереження...' : 'Зберегти'}
              </button>

              <button
                type="button"
                onClick={handleCancel}
                disabled={mutation.isPending}
              >
                Скасувати
              </button>
            </div>
          )}

          {error && (
            <p className={styles.avatarEditError} role="alert">
              {error}
            </p>
          )}
        </>
      )}

      <div className={styles.content}>
        <div className={styles.title}>
          <h1 className={styles.name}>{user.name}</h1>
        </div>

        <p className={styles.meta}>Мої історії: {user.articlesAmount ?? 0}</p>

        {children}
      </div>
    </div>
  );
}
