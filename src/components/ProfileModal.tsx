import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { AVATAR_OPTIONS, type UserProfile } from '../hooks/useFocusRoomSocket';
import { AvatarWithFallback } from './AvatarWithFallback';

interface ProfileModalProps {
  isOpen: boolean;
  profile: UserProfile;
  onClose: () => void;
  onSave: (updates: { name: string; role: string; avatarUrl: string }) => void;
}

export function ProfileModal({
  isOpen,
  profile,
  onClose,
  onSave,
}: ProfileModalProps) {
  const [name, setName] = useState(profile.name);
  const [role, setRole] = useState(profile.role);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim() || profile.name;
    const cleanRole = role.trim() || profile.role;
    onSave({ name: cleanName, role: cleanRole, avatarUrl });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-4">
          <h2
            id="profile-modal-title"
            className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50"
          >
            Tùy chỉnh bàn làm việc
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="desk-name"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Tên hiển thị
            </label>
            <input
              id="desk-name"
              type="text"
              maxLength={40}
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="desk-role"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Vai trò hoặc lĩnh vực
            </label>
            <input
              id="desk-role"
              type="text"
              maxLength={40}
              required
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Chọn ảnh đại diện
            </span>
            <div className="mt-2 grid grid-cols-6 gap-2">
              {AVATAR_OPTIONS.map((option) => {
                const selected = avatarUrl === option.url;
                return (
                  <button
                    key={option.url}
                    type="button"
                    onClick={() => setAvatarUrl(option.url)}
                    aria-label={`Chọn ảnh đại diện ${option.label}`}
                    className={`flex items-center justify-center rounded-lg p-1 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      selected
                        ? 'ring-2 ring-indigo-600 dark:ring-indigo-400'
                        : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    <AvatarWithFallback
                      src={option.url}
                      name={option.label}
                      sizeClass="h-11 w-11"
                      roundedClass="rounded-md"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:text-slate-950 dark:hover:bg-indigo-400"
            >
              Lưu thông tin
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
