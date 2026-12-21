import { useRef, useState, type ChangeEvent } from 'react';
import { FaCheck, FaCloudUploadAlt, FaCopy, FaFilePdf, FaSpinner, FaTrash } from 'react-icons/fa';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  useDeleteMediaMutation,
  useMediaLibrary,
  useUploadMediaMutation,
} from '@/hooks/useSiteContent';
import type { MediaFolder } from '@/lib/projectsApi';

const FOLDERS: Array<{ id: MediaFolder; label: string }> = [
  { id: 'projects', label: 'Couvertures projets' },
  { id: 'avatars', label: 'Photos de présentation' },
  { id: 'logos', label: 'Logos & OG Cover' },
  { id: 'certifications', label: 'Certifications' },
  { id: 'cv', label: 'CV (PDF)' },
  { id: 'general', label: 'Général' },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`;
}

export function MediaLibraryPanel() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFolder, setSelectedFolder] = useState<MediaFolder>('projects');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const mediaQuery = useMediaLibrary(true);
  const uploadMutation = useUploadMediaMutation();
  const deleteMutation = useDeleteMediaMutation();

  async function handleFilesSelected(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    setStatusMessage(null);
    try {
      for (const file of files) {
        await uploadMutation.mutateAsync({ file, folder: selectedFolder });
      }
      setStatusMessage({
        type: 'success',
        text: `${files.length} fichier(s) téléversé(s) dans Neon Object Storage.`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erreur lors du téléversement.',
      });
    }
  }

  async function handleCopy(url: string, key: string) {
    await navigator.clipboard?.writeText(url);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  }

  async function handleDelete(key: string) {
    setStatusMessage(null);
    try {
      await deleteMutation.mutateAsync(key);
      setStatusMessage({ type: 'success', text: `Fichier « ${key} » supprimé.` });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Impossible de supprimer le fichier.',
      });
    }
  }

  const items = mediaQuery.data ?? [];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Médiathèque Neon Object Storage</CardTitle>
            <CardDescription>
              Téléversez vos photos de présentation, logos, couvertures de projets, attestations et CV PDF.
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedFolder}
              onChange={(e) => setSelectedFolder(e.target.value as MediaFolder)}
              className="h-10 rounded-xl border border-border bg-background px-3 text-xs font-medium text-text"
            >
              {FOLDERS.map((folder) => (
                <option key={folder.id} value={folder.id}>
                  {folder.label}
                </option>
              ))}
            </select>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml,application/pdf"
              onChange={handleFilesSelected}
              className="hidden"
            />
            <Button
              type="button"
              size="sm"
              disabled={uploadMutation.isPending}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploadMutation.isPending ? (
                <FaSpinner className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <FaCloudUploadAlt className="h-4 w-4" aria-hidden="true" />
              )}
              {uploadMutation.isPending ? 'Envoi…' : 'Téléverser des fichiers'}
            </Button>
          </div>
        </CardHeader>

        {statusMessage && (
          <CardContent className="pt-0">
            <div
              className={`rounded-xl border px-4 py-3 text-sm ${
                statusMessage.type === 'success'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-red-500/40 bg-red-500/10 text-red-400'
              }`}
            >
              {statusMessage.text}
            </div>
          </CardContent>
        )}
      </Card>

      {mediaQuery.isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-primary" />
        </div>
      ) : items.length === 0 ? (
        <Card className="p-12 text-center text-sm text-text-muted">
          Aucun média dans votre bucket pour l’instant. Téléversez une image ci-dessus.
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => {
            const isPdf = item.key.toLowerCase().endsWith('.pdf');
            const folderTag = item.key.split('/')[0] ?? 'general';
            return (
              <Card key={item.key} className="flex flex-col overflow-hidden">
                <div className="aspect-video bg-surface-2">
                  {isPdf ? (
                    <div className="flex h-full flex-col items-center justify-center gap-2 text-primary">
                      <FaFilePdf className="h-10 w-10" aria-hidden="true" />
                      <span className="text-xs font-semibold">Document PDF</span>
                    </div>
                  ) : (
                    <img
                      src={item.url}
                      alt={item.key}
                      className={
                        item.key.startsWith('logos/')
                          ? 'h-full w-full object-contain p-2'
                          : 'h-full w-full object-cover'
                      }
                      loading="lazy"
                    />
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="outline">{folderTag}</Badge>
                      <span className="text-[11px] text-text-muted">{formatBytes(item.size)}</span>
                    </div>
                    <p className="truncate font-mono text-xs text-text" title={item.key}>
                      {item.key.split('/').slice(1).join('/') || item.key}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      className="flex-1"
                      onClick={() => void handleCopy(item.url, item.key)}
                    >
                      {copiedKey === item.key ? (
                        <FaCheck className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                      ) : (
                        <FaCopy className="h-3 w-3" aria-hidden="true" />
                      )}
                      {copiedKey === item.key ? 'Copié' : 'Copier URL'}
                    </Button>

                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={deleteMutation.isPending}
                      onClick={() => void handleDelete(item.key)}
                      aria-label={`Supprimer ${item.key}`}
                      className="text-red-400 hover:border-red-500/40 hover:bg-red-500/10"
                    >
                      <FaTrash className="h-3 w-3" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
