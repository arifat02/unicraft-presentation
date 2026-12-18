
import { useEffect, useState } from 'react';
import { ImagePlus, Loader2, Trash2, Upload } from 'lucide-react';
import { supabase } from '../../lib/supabase';

type Category = {
  id: string;
  name: string;
  image_url: string | null;
  sort_order: number;
};

const BUCKET = 'category-images';
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

function getStoragePath(imageUrl: string): string | null {
  try {
    const url = new URL(imageUrl);
    const marker = `/storage/v1/object/public/${BUCKET}/`;
    const index = url.pathname.indexOf(marker);

    if (index === -1) return null;

    return decodeURIComponent(url.pathname.slice(index + marker.length));
  } catch {
    return null;
  }
}

export default function CategoryManagement() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  async function fetchCategories() {
    setLoading(true);
    setError('');

    const { data, error } = await supabase
      .from('product_categories')
      .select('id, name, image_url, sort_order')
      .order('sort_order', { ascending: true });

    if (error) {
      setError(error.message);
    } else {
      setCategories((data || []) as Category[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    void fetchCategories();
  }, []);

  async function handleUpload(
    category: Category,
    file: File,
    input: HTMLInputElement
  ) {
    setError('');
    setMessage('');

    if (!file.type.startsWith('image/')) {
      setError('Please select an image file.');
      input.value = '';
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError('Image size must be 5 MB or less.');
      input.value = '';
      return;
    }

    setUploadingId(category.id);

    let uploadedPath: string | null = null;

    try {
      const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const safeExtension = /^[a-z0-9]+$/.test(extension)
        ? extension
        : 'jpg';

      uploadedPath = `${category.id}/${crypto.randomUUID()}.${safeExtension}`;

      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(uploadedPath, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type,
        });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from(BUCKET)
        .getPublicUrl(uploadedPath);

      const newImageUrl = publicUrlData.publicUrl;

      const { error: updateError } = await supabase
        .from('product_categories')
        .update({ image_url: newImageUrl })
        .eq('id', category.id);

      if (updateError) throw updateError;

      // Remove the previous image after the new URL is saved.
      if (category.image_url) {
        const oldPath = getStoragePath(category.image_url);

        if (oldPath) {
          const { error: oldImageError } = await supabase.storage
            .from(BUCKET)
            .remove([oldPath]);

          if (oldImageError) {
            console.warn('Could not remove previous category image:', oldImageError);
          }
        }
      }

      setCategories((current) =>
        current.map((item) =>
          item.id === category.id
            ? { ...item, image_url: newImageUrl }
            : item
        )
      );

      setMessage(`${category.name} image uploaded successfully.`);
    } catch (err: unknown) {
      // Clean up the new upload if saving its URL failed.
      if (uploadedPath) {
        await supabase.storage.from(BUCKET).remove([uploadedPath]);
      }

      console.error('Category image upload failed:', err);
      setError(
        err instanceof Error
          ? err.message
          : 'Could not upload the category image.'
      );
    } finally {
      setUploadingId(null);
      input.value = '';
    }
  }

  async function handleRemove(category: Category) {
    if (!category.image_url) return;

    const confirmed = window.confirm(
      `Remove the image for "${category.name}"?`
    );

    if (!confirmed) return;

    setError('');
    setMessage('');
    setRemovingId(category.id);

    try {
      const { error: updateError } = await supabase
        .from('product_categories')
        .update({ image_url: null })
        .eq('id', category.id);

      if (updateError) throw updateError;

      setCategories((current) =>
        current.map((item) =>
          item.id === category.id
            ? { ...item, image_url: null }
            : item
        )
      );

      const oldPath = getStoragePath(category.image_url);

      if (oldPath) {
        const { error: storageError } = await supabase.storage
          .from(BUCKET)
          .remove([oldPath]);

        if (storageError) {
          console.warn('Could not delete the old storage image:', storageError);
        }
      }

      setMessage(`${category.name} image removed.`);
    } catch (err: unknown) {
      console.error('Could not remove category image:', err);
      setError(
        err instanceof Error
          ? err.message
          : 'Could not remove the category image.'
      );
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <section className="dashboard-panel" style={{ marginBottom: 24 }}>
      <div className="panel-heading">
        <div>
          <h2>Category images</h2>
          <p>Upload and manage the photos shown on the shop homepage.</p>
        </div>

        <button
          className="button button-plain"
          onClick={() => void fetchCategories()}
          disabled={loading || uploadingId !== null || removingId !== null}
        >
          Refresh
        </button>
      </div>

      {error && (
        <p role="alert" style={{ color: '#b42318', overflowWrap: 'anywhere' }}>
          {error}
        </p>
      )}

      {message && (
        <p role="status" style={{ color: '#237a45' }}>
          {message}
        </p>
      )}

      {loading ? (
        <p>Loading categories...</p>
      ) : categories.length === 0 ? (
        <p>No categories found.</p>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
            gap: 18,
          }}
        >
          {categories.map((category) => {
            const isUploading = uploadingId === category.id;
            const isRemoving = removingId === category.id;
            const isBusy = uploadingId !== null || removingId !== null;

            return (
              <div
                key={category.id}
                style={{
                  border: '1px solid #e8e2d9',
                  borderRadius: 10,
                  padding: 12,
                  minWidth: 0,
                }}
              >
                <div
                  style={{
                    width: '100%',
                    aspectRatio: '4 / 3',
                    borderRadius: 7,
                    overflow: 'hidden',
                    background: '#f2eee8',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 12,
                  }}
                >
                  {category.image_url ? (
                    <img
                      src={category.image_url}
                      alt={category.name}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                      }}
                    />
                  ) : (
                    <div style={{ textAlign: 'center', color: '#82796f' }}>
                      <ImagePlus size={28} />
                      <p style={{ margin: '6px 0 0', fontSize: 13 }}>
                        No image uploaded
                      </p>
                    </div>
                  )}
                </div>

                <b style={{ display: 'block', marginBottom: 12 }}>
                  {category.name}
                </b>

                <label
                  className="button button-dark"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    cursor: isBusy ? 'not-allowed' : 'pointer',
                    opacity: isBusy ? 0.6 : 1,
                    width: '100%',
                    boxSizing: 'border-box',
                  }}
                >
                  {isUploading ? (
                    <>
                      <Loader2 size={16} /> Uploading...
                    </>
                  ) : (
                    <>
                      <Upload size={16} />
                      {category.image_url ? 'Replace image' : 'Choose image'}
                    </>
                  )}

                  <input
                    type="file"
                    accept="image/*"
                    disabled={isBusy}
                    style={{ display: 'none' }}
                    onChange={(event) => {
                      const input = event.currentTarget;
                      const file = input.files?.[0];

                      if (file) {
                        void handleUpload(category, file, input);
                      }
                    }}
                  />
                </label>

                {category.image_url && (
                  <button
                    type="button"
                    className="button button-plain"
                    style={{
                      width: '100%',
                      marginTop: 8,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                    }}
                    disabled={isBusy}
                    onClick={() => void handleRemove(category)}
                  >
                    {isRemoving ? (
                      <>
                        <Loader2 size={16} /> Removing...
                      </>
                    ) : (
                      <>
                        <Trash2 size={16} /> Remove image
                      </>
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
