import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { FaCheck, FaCloudUploadAlt, FaFilePdf, FaImages, FaSpinner, FaTimes } from 'react-icons/fa';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useMediaLibrary, useUploadMediaMutation } from '@/hooks/useSiteContent';
import type { MediaFolder } from '@/lib/projectsApi';
import { cn } from '@/lib/utils';

interface ImageUploaderProps {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  folder?: MediaFolder;
  accept?: string;
  placeholder?: string;
  helperText?: string;
  isDocument?: boolean;
}

export function ImageUploader({
  label,
  value,
  onChange,
  folder = 'general',
  accept = 'image/jpeg,image/png,image/webp,image/gif,image/svg+xml',
  placeholder = 'https://... ou /images/...',
  helperText,
  isDocument = false,
}: ImageUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadMutation = useUploadMediaMutation();
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const mediaQuery = useMediaLibrary(galleryOpen);

  async function processFile(file: File) {
    setErrorMsg(null);
    try {
      const uploaded = await uploadMutation.mutateAsync({ file, folder });
      onChange(uploaded.url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur lors du téléversement.');
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      void processFile(file);
    }
    e.target.value = '';
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  }

  const isPdf = isDocument || value.toLowerCase().endsWith('.pdf');
  const galleryItems = (mediaQuery.data ?? []).filter((item) => {
    const lower = item.key.toLowerCase();
    return isDocument ? lower.endsWith('.pdf') : !lower.endsWith('.pdf');
  });

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-medium text-text-muted">{label}</label>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-text-muted hover:text-red-400"
          >
            <FaTimes className="h-2.5 w-2.5" aria-hidden="true" />
            Effacer
          </button>
        )}
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={cn(
          'flex flex-col gap-3 rounded-xl border border-dashed p-3 transition-colors sm:flex-row sm:items-center',
          dragOver
            ? 'border-primary bg-primary/10'
            : 'border-border bg-background/70 hover:border-primary/40',
        )}
      >
        <div className="flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface-2">
          {value ? (
            isPdf ? (
              <div className="flex flex-col items-center gap-1 px-2 text-center text-primary">
                <FaFilePdf className="h-6 w-6" aria-hidden="true" />
                <span className="max-w-full truncate text-[10px] font-medium">PDF</span>
              </div>
            ) : (
              <img
                src={value}
                alt={label}
                className={cn(
                  'h-full w-full',
                  folder === 'logos' ? 'object-contain p-1' : 'object-cover',
                )}
              />
            )
          ) : (
            <FaCloudUploadAlt className="h-5 w-5 text-text-muted" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <Input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="h-9 text-xs"
          />

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept={accept}
              onChange={handleFileChange}
              className="hidden"
            />
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={uploadMutation.isPending}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploadMutation.isPending ? (
                <FaSpinner className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <FaCloudUploadAlt className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {uploadMutation.isPending ? 'Envoi…' : 'Téléverser'}
            </Button>

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setGalleryOpen((o) => !o)}
            >
              <FaImages className="h-3.5 w-3.5" aria-hidden="true" />
              Médiathèque
            </Button>
          </div>
        </div>
      </div>

      {helperText && <p className="text-[11px] text-text-muted">{helperText}</p>}

      {errorMsg && (
        <p role="alert" className="text-xs text-red-400">
          {errorMsg}
        </p>
      )}

      {galleryOpen && (
        <div className="rounded-xl border border-border bg-surface p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-text">
              Fichiers enregistrés dans Neon Storage
            </span>
            <button
              type="button"
              onClick={() => setGalleryOpen(false)}
              className="text-xs text-text-muted hover:text-text"
            >
              Fermer
            </button>
          </div>

          {mediaQuery.isLoading ? (
            <p className="py-4 text-center text-xs text-text-muted">Chargement…</p>
          ) : galleryItems.length === 0 ? (
            <p className="py-4 text-center text-xs text-text-muted">
              Aucun fichier envoyé pour le moment.
            </p>
          ) : (
            <div className="grid max-h-56 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">
              {galleryItems.map((item) => {
                const selected = value === item.url;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      onChange(item.url);
                      setGalleryOpen(false);
                    }}
                    className={cn(
                      'group relative overflow-hidden rounded-lg border bg-background p-1 text-left transition-all',
                      selected ? 'border-primary ring-2 ring-primary/40' : 'border-border hover:border-primary/50',
                    )}
                  >
                    <div className="aspect-video overflow-hidden rounded bg-surface-2">
                      {item.key.endsWith('.pdf') ? (
                        <div className="flex h-full items-center justify-center text-primary">
                          <FaFilePdf className="h-5 w-5" />
                        </div>
                      ) : (
                        <img
                          src={item.url}
                          alt={item.key}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      )}
                    </div>
                    <p className="mt-1 truncate text-[10px] text-text-muted">{item.key}</p>
                    {selected && (
                      <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-white">
                        <FaCheck className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
