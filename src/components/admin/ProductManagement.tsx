
import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { supabase } from '../../lib/supabase';
import {
  ArrowDown,
  ArrowUp,
  Edit,
  ImagePlus,
  Package,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';

type ProductStatus = 'draft' | 'active' | 'archived';

type Product = {
  id: string;
  category_id: string | null;
  artist_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  compare_at_price: number | null;
  stock_quantity: number;
  status: ProductStatus;
  is_featured: boolean;
  is_handmade: boolean;
  created_at: string;
};

type Category = {
  id: string;
  name: string;
  is_active: boolean;
};

type Artist = {
  user_id: string;
  display_name: string;
};

type ProductImage = {
  id: string;
  product_id: string;
  image_url: string;
  alt_text: string | null;
  sort_order: number;
};

type ExistingImageDraft = {
  kind: 'existing';
  id: string;
  image_url: string;
  alt_text: string | null;
  sort_order: number;
  previewUrl: string;
};

type NewImageDraft = {
  kind: 'new';
  key: string;
  file: File;
  previewUrl: string;
};

type ImageDraft = ExistingImageDraft | NewImageDraft;

type ProductForm = {
  name: string;
  description: string;
  category_id: string;
  artist_id: string;
  price: string;
  compare_at_price: string;
  stock_quantity: string;
  status: ProductStatus;
  is_featured: boolean;
  is_handmade: boolean;
};

const PRODUCT_IMAGE_BUCKET = 'product-images';
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

const emptyForm: ProductForm = {
  name: '',
  description: '',
  category_id: '',
  artist_id: '',
  price: '',
  compare_at_price: '',
  stock_quantity: '0',
  status: 'draft',
  is_featured: false,
  is_handmade: true,
};

function createSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getProductImageUrl(imageValue: string) {
  if (/^https?:\/\//i.test(imageValue)) {
    return imageValue;
  }

  const { data } = supabase.storage
    .from(PRODUCT_IMAGE_BUCKET)
    .getPublicUrl(imageValue);

  return data.publicUrl;
}

function getStorageObjectPath(imageValue: string): string | null {
  const publicUrlMarker =
    `/storage/v1/object/public/${PRODUCT_IMAGE_BUCKET}/`;

  const markerIndex = imageValue.indexOf(publicUrlMarker);

  if (markerIndex !== -1) {
    const encodedPath = imageValue
      .slice(markerIndex + publicUrlMarker.length)
      .split('?')[0];

    try {
      return decodeURIComponent(encodedPath);
    } catch {
      return encodedPath;
    }
  }

  // Newly uploaded images are stored as paths, not full URLs.
  if (!/^https?:\/\//i.test(imageValue)) {
    return imageValue;
  }

  // Do not attempt to delete externally hosted images.
  return null;
}

function makeExistingImageDraft(image: ProductImage): ExistingImageDraft {
  return {
    kind: 'existing',
    id: image.id,
    image_url: image.image_url,
    alt_text: image.alt_text,
    sort_order: image.sort_order,
    previewUrl: getProductImageUrl(image.image_url),
  };
}

export default function ProductManagement() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [productImages, setProductImages] = useState<ProductImage[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [showNewCategory, setShowNewCategory] = useState(false);
const [newCategoryName, setNewCategoryName] = useState('');
const [categorySaving, setCategorySaving] = useState(false);

  // Images currently shown in the product form.
  const [imageItems, setImageItems] = useState<ImageDraft[]>([]);

  // Original database images, used to detect removals.
  const [originalImages, setOriginalImages] = useState<ProductImage[]>([]);

  useEffect(() => {
    void loadData();
  }, []);

  const firstImageByProduct = useMemo(() => {
    const imageMap = new Map<string, ProductImage>();

    for (const image of productImages) {
      if (!imageMap.has(image.product_id)) {
        imageMap.set(image.product_id, image);
      }
    }

    return imageMap;
  }, [productImages]);

  async function loadData() {
    setLoading(true);
    setError('');

    try {
      const [
        productsResult,
        categoriesResult,
        artistsResult,
        imagesResult,
      ] = await Promise.all([
        supabase
          .from('products')
          .select('*')
          .order('created_at', { ascending: false }),

        supabase
          .from('product_categories')
          .select('id, name, is_active')
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),

        supabase
          .from('artist_profiles')
          .select('user_id, display_name')
          .order('display_name', { ascending: true }),

        supabase
          .from('product_images')
          .select('id, product_id, image_url, alt_text, sort_order')
          .order('sort_order', { ascending: true }),
      ]);

      if (productsResult.error) throw productsResult.error;
      if (categoriesResult.error) throw categoriesResult.error;
      if (artistsResult.error) throw artistsResult.error;
      if (imagesResult.error) throw imagesResult.error;

      setProducts((productsResult.data || []) as Product[]);
      setCategories((categoriesResult.data || []) as Category[]);
      setArtists((artistsResult.data || []) as Artist[]);
      setProductImages((imagesResult.data || []) as ProductImage[]);
    } catch (err: unknown) {
      console.error('Product management loading failed:', err);

      setError(
        err instanceof Error
          ? err.message
          : 'Could not load product management data.'
      );
    } finally {
      setLoading(false);
    }
  }

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const searchValue = search.toLowerCase();

      const matchesSearch =
        product.name.toLowerCase().includes(searchValue) ||
        product.slug.toLowerCase().includes(searchValue);

      const matchesStatus =
        statusFilter === 'all' || product.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [products, search, statusFilter]);

  function revokeNewImagePreviews(items: ImageDraft[] = imageItems) {
    items.forEach((item) => {
      if (item.kind === 'new') {
        URL.revokeObjectURL(item.previewUrl);
      }
    });
  }

  function resetImageDraft() {
    revokeNewImagePreviews();
    setImageItems([]);
    setOriginalImages([]);
    setImageLoading(false);
  }

  function closeModal() {
    if (saving) return;

    resetImageDraft();
    setModalOpen(false);
    setEditingProduct(null);
    setForm(emptyForm);
    setError('');
    setShowNewCategory(false);
setNewCategoryName('');
  }

  function openAddModal() {
    resetImageDraft();

    setEditingProduct(null);
    setForm(emptyForm);
    setError('');
    setSuccess('');
    setModalOpen(true);
    setShowNewCategory(false);
setNewCategoryName('');
  }

  async function openEditModal(product: Product) {
    resetImageDraft();

    setEditingProduct(product);

    setForm({
      name: product.name,
      description: product.description || '',
      category_id: product.category_id || '',
      artist_id: product.artist_id || '',
      price: String(product.price),
      compare_at_price:
        product.compare_at_price === null
          ? ''
          : String(product.compare_at_price),
      stock_quantity: String(product.stock_quantity),
      status: product.status,
      is_featured: product.is_featured,
      is_handmade: product.is_handmade,
    });

    setError('');
    setSuccess('');
    setModalOpen(true);
    setImageLoading(true);

    try {
      const { data, error: imagesError } = await supabase
        .from('product_images')
        .select('id, product_id, image_url, alt_text, sort_order')
        .eq('product_id', product.id)
        .order('sort_order', { ascending: true });

      if (imagesError) throw imagesError;

      const images = (data || []) as ProductImage[];

      setOriginalImages(images);
      setImageItems(images.map(makeExistingImageDraft));
    } catch (err: unknown) {
      console.error('Product images loading failed:', err);

      setError(
        err instanceof Error
          ? err.message
          : 'Could not load this product’s images.'
      );
    } finally {
      setImageLoading(false);
    }
  }

  function updateForm<K extends keyof ProductForm>(
    key: K,
    value: ProductForm[K]
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }
async function handleCreateCategory() {
  const name = newCategoryName.trim();

  if (!name) {
    setError('Please enter a category name.');
    return;
  }

  const slug = createSlug(name);

  if (!slug) {
    setError('Please enter a valid category name.');
    return;
  }

  setCategorySaving(true);
  setError('');
  setSuccess('');

  try {
    const { data, error: insertError } = await supabase
      .from('product_categories')
      .insert({
        name,
        slug,
        is_active: true,
      })
      .select('id, name, is_active')
      .single();

    if (insertError) {
      if (insertError.code === '23505') {
        throw new Error(
          'A category with this name or slug already exists. Please choose another name.'
        );
      }

      throw insertError;
    }

    const newCategory = data as Category;

    setCategories((current) => [...current, newCategory]);

    updateForm('category_id', newCategory.id);

    setNewCategoryName('');
    setShowNewCategory(false);

    setSuccess(`Category "${newCategory.name}" created successfully.`);
  } catch (err: unknown) {
    console.error('Category creation failed:', err);

    setError(
      err instanceof Error
        ? err.message
        : 'Could not create the category.'
    );
  } finally {
    setCategorySaving(false);
  }
}
  function handleImageSelection(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files || []);

    // Allow the same file to be selected again later.
    event.currentTarget.value = '';

    if (files.length === 0) return;

    const validImages: NewImageDraft[] = [];
    const rejectedFiles: string[] = [];

    files.forEach((file) => {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        rejectedFiles.push(`${file.name}: unsupported image format.`);
        return;
      }

      if (file.size > MAX_IMAGE_SIZE) {
        rejectedFiles.push(`${file.name}: image must be 5 MB or smaller.`);
        return;
      }

      const key =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

      validImages.push({
        kind: 'new',
        key,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    });

    if (rejectedFiles.length > 0) {
      setError(rejectedFiles.join(' '));
    } else {
      setError('');
    }

    if (validImages.length > 0) {
      setImageItems((current) => [...current, ...validImages]);
    }
  }

  function removeImage(index: number) {
    const image = imageItems[index];

    if (!image) return;

    if (image.kind === 'new') {
      URL.revokeObjectURL(image.previewUrl);
    }

    setImageItems((current) =>
      current.filter((_, currentIndex) => currentIndex !== index)
    );
  }

  function moveImage(index: number, direction: -1 | 1) {
    const destination = index + direction;

    if (destination < 0 || destination >= imageItems.length) {
      return;
    }

    setImageItems((current) => {
      const updated = [...current];

      [updated[index], updated[destination]] = [
        updated[destination],
        updated[index],
      ];

      return updated;
    });
  }

  async function reloadImageDraft(productId: string) {
    const { data, error: imagesError } = await supabase
      .from('product_images')
      .select('id, product_id, image_url, alt_text, sort_order')
      .eq('product_id', productId)
      .order('sort_order', { ascending: true });

    if (imagesError) throw imagesError;

    const images = (data || []) as ProductImage[];

    revokeNewImagePreviews();
    setOriginalImages(images);
    setImageItems(images.map(makeExistingImageDraft));
  }

  async function saveProductImages(productId: string) {
    const uploadedPaths: string[] = [];
    let databaseChanged = false;

    try {
      // Upload newly selected images to Supabase Storage.
      const newImages: {
        path: string;
        sortOrder: number;
      }[] = [];

      for (let index = 0; index < imageItems.length; index += 1) {
        const item = imageItems[index];

        if (item.kind !== 'new') continue;

        const uniqueId =
          typeof crypto !== 'undefined' && 'randomUUID' in crypto
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

        const safeFileName = item.file.name
          .toLowerCase()
          .replace(/[^a-z0-9._-]+/g, '-');

        const storagePath = `${productId}/${uniqueId}-${safeFileName}`;

        const { error: uploadError } = await supabase.storage
          .from(PRODUCT_IMAGE_BUCKET)
          .upload(storagePath, item.file, {
            cacheControl: '3600',
            upsert: false,
            contentType: item.file.type,
          });

        if (uploadError) throw uploadError;

        uploadedPaths.push(storagePath);

        newImages.push({
          path: storagePath,
          sortOrder: index,
        });
      }

      // Save the uploaded image paths in product_images.
      if (newImages.length > 0) {
        const imageRows = newImages.map((image) => ({
          product_id: productId,
          image_url: image.path,
          alt_text: `${form.name.trim()} product photo`,
          sort_order: image.sortOrder,
        }));

        const { error: insertImagesError } = await supabase
          .from('product_images')
          .insert(imageRows);

        if (insertImagesError) throw insertImagesError;

        databaseChanged = true;
      }

      // Update the order of existing images.
      for (let index = 0; index < imageItems.length; index += 1) {
        const item = imageItems[index];

        if (item.kind !== 'existing') continue;

        const original = originalImages.find(
          (image) => image.id === item.id
        );

        if (original && original.sort_order === index) {
          continue;
        }

        const { error: orderError } = await supabase
          .from('product_images')
          .update({ sort_order: index })
          .eq('id', item.id);

        if (orderError) throw orderError;

        databaseChanged = true;
      }

      // Find previously saved images removed from the form.
      const retainedIds = new Set(
        imageItems
          .filter(
            (item): item is ExistingImageDraft =>
              item.kind === 'existing'
          )
          .map((item) => item.id)
      );

      const removedImages = originalImages.filter(
        (image) => !retainedIds.has(image.id)
      );

      if (removedImages.length > 0) {
        const removedIds = removedImages.map((image) => image.id);

        const { error: deleteRowsError } = await supabase
          .from('product_images')
          .delete()
          .in('id', removedIds);

        if (deleteRowsError) throw deleteRowsError;

        databaseChanged = true;

        // Delete the actual Storage files as well.
        const storagePaths = removedImages
          .map((image) => getStorageObjectPath(image.image_url))
          .filter((path): path is string => path !== null);

        if (storagePaths.length > 0) {
          const { error: storageDeleteError } = await supabase.storage
            .from(PRODUCT_IMAGE_BUCKET)
            .remove(storagePaths);

          if (storageDeleteError) {
            throw new Error(
              `Image records were removed, but some Storage files could not be deleted: ${storageDeleteError.message}`
            );
          }
        }
      }

      // Refresh the final image list from the database.
      await reloadImageDraft(productId);
    } catch (err: unknown) {
      // Clean up uploads if their database records were never saved.
      if (uploadedPaths.length > 0 && !databaseChanged) {
        const { error: cleanupError } = await supabase.storage
          .from(PRODUCT_IMAGE_BUCKET)
          .remove(uploadedPaths);

        if (cleanupError) {
          console.error('Uploaded image cleanup failed:', cleanupError);
        }
      }

      // If some database changes already succeeded, reload the actual
      // saved images so another attempt does not create duplicates.
      if (databaseChanged) {
        try {
          await reloadImageDraft(productId);
        } catch (reloadError) {
          console.error('Could not refresh product images:', reloadError);
        }
      }

      throw err;
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSuccess('');

    const price = Number(form.price);

    const compareAtPrice =
      form.compare_at_price.trim() === ''
        ? null
        : Number(form.compare_at_price);

    const stock = Number(form.stock_quantity);

    if (!form.name.trim()) {
      setError('Please enter a product name.');
      return;
    }

    if (!Number.isFinite(price) || price < 0) {
      setError('Please enter a valid non-negative price.');
      return;
    }

    if (
      compareAtPrice !== null &&
      (!Number.isFinite(compareAtPrice) || compareAtPrice < price)
    ) {
      setError(
        'Compare-at price must be greater than or equal to the selling price.'
      );
      return;
    }

    if (!Number.isInteger(stock) || stock < 0) {
      setError('Stock quantity must be a non-negative whole number.');
      return;
    }

    const slug = createSlug(form.name);

    if (!slug) {
      setError('Please enter a valid product name.');
      return;
    }

    setSaving(true);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;

      if (!user) {
        throw new Error('Please sign in again before managing products.');
      }

      const productData = {
        name: form.name.trim(),
        slug,
        description: form.description.trim() || null,
        category_id: form.category_id || null,
        artist_id: form.artist_id || null,
        price,
        compare_at_price: compareAtPrice,
        stock_quantity: stock,
        status: form.status,
        is_featured: form.is_featured,
        is_handmade: form.is_handmade,
      };

      let savedProduct: Product;

      if (editingProduct) {
        const { data, error: updateError } = await supabase
          .from('products')
          .update(productData)
          .eq('id', editingProduct.id)
          .select('*')
          .single();

        if (updateError) throw updateError;

        savedProduct = data as Product;
      } else {
        const { data, error: insertError } = await supabase
          .from('products')
          .insert({
            ...productData,
            created_by: user.id,
          })
          .select('*')
          .single();

        if (insertError) throw insertError;

        savedProduct = data as Product;
      }

      // Keep the saved product ID so image uploads can be retried
      // without creating a duplicate product.
      setEditingProduct(savedProduct);

      await saveProductImages(savedProduct.id);

      const successMessage = editingProduct
        ? 'Product updated successfully.'
        : 'Product added successfully.';

      revokeNewImagePreviews();

      setModalOpen(false);
      setEditingProduct(null);
      setForm(emptyForm);
      setImageItems([]);
      setOriginalImages([]);

      setSuccess(successMessage);

      await loadData();
    } catch (err: unknown) {
      console.error('Product save failed:', err);

      setError(
        err instanceof Error
          ? err.message
          : 'Could not save the product.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(product: Product) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"? This cannot be undone.`
    );

    if (!confirmed) return;

    setError('');
    setSuccess('');

    try {
      const { data: images, error: imagesError } = await supabase
        .from('product_images')
        .select('image_url')
        .eq('product_id', product.id);

      if (imagesError) throw imagesError;

      const { error: deleteError } = await supabase
        .from('products')
        .delete()
        .eq('id', product.id);

      if (deleteError) throw deleteError;

      const storagePaths = (images || [])
        .map((image) => getStorageObjectPath(image.image_url))
        .filter((path): path is string => path !== null);

      let cleanupWarning = '';

      if (storagePaths.length > 0) {
        const { error: storageError } = await supabase.storage
          .from(PRODUCT_IMAGE_BUCKET)
          .remove(storagePaths);

        if (storageError) {
          console.error('Product photo cleanup failed:', storageError);
          cleanupWarning =
            ' Some photo files could not be removed from Storage.';
        }
      }

      setSuccess(`Product deleted successfully.${cleanupWarning}`);

      await loadData();
    } catch (err: unknown) {
      console.error('Product deletion failed:', err);

      setError(
        err instanceof Error
          ? err.message
          : 'Could not delete the product.'
      );
    }
  }

  function getCategoryName(categoryId: string | null) {
    if (!categoryId) return 'Uncategorized';

    return (
      categories.find((category) => category.id === categoryId)?.name ||
      'Category unavailable'
    );
  }

  function getArtistName(artistId: string | null) {
    if (!artistId) return 'UniCraft';

    return (
      artists.find((artist) => artist.user_id === artistId)?.display_name ||
      'Artist unavailable'
    );
  }

  return (
    <section className="dashboard-panel product-management">
      <div className="panel-heading">
        <div>
          <h2>Product management</h2>
          <p>
            Manage all UniCraft products and collaborating artists' products.
          </p>
        </div>

        <button
          className="button button-dark"
          onClick={openAddModal}
          type="button"
        >
          <Plus size={16} /> Add product
        </button>
      </div>

      <div className="product-management-toolbar">
        <div className="product-search">
          <Search size={17} />

          <input
            type="search"
            placeholder="Search products..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Filter products by status"
        >
          <option value="all">All statuses</option>
          <option value="draft">Draft</option>
          <option value="active">Active</option>
          <option value="archived">Archived</option>
        </select>

        <button
          className="button button-plain"
          onClick={() => void loadData()}
          disabled={loading}
          type="button"
        >
          {loading ? 'Loading...' : 'Refresh'}
        </button>
      </div>

      {error && (
        <p
          role="alert"
          style={{ color: '#b42318', overflowWrap: 'anywhere' }}
        >
          {error}
        </p>
      )}

      {success && (
        <p role="status" style={{ color: '#18794e' }}>
          {success}
        </p>
      )}

      {loading ? (
        <p>Loading products...</p>
      ) : filteredProducts.length === 0 ? (
        <div className="product-management-empty">
          <Package size={30} />
          <p>No products found.</p>
          <small>Add a product or change your search filters.</small>
        </div>
      ) : (
        <div className="product-management-list">
          {filteredProducts.map((product) => {
            const mainImage = firstImageByProduct.get(product.id);

            return (
              <div
                className="moderation-row product-management-row"
                key={product.id}
              >
                <div
                  className="moderation-thumb"
                  style={{
                    overflow: 'hidden',
                    padding: 0,
                    flexShrink: 0,
                  }}
                >
                  {mainImage ? (
                    <img
                      src={getProductImageUrl(mainImage.image_url)}
                      alt={mainImage.alt_text || product.name}
                      loading="lazy"
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        display: 'block',
                      }}
                    />
                  ) : (
                    <Package size={18} />
                  )}
                </div>

                <div className="product-management-info">
                  <b>{product.name}</b>

                  <small>
                    {getCategoryName(product.category_id)}
                    {' · '}
                    {getArtistName(product.artist_id)}
                  </small>

                  <small>
                    ৳{Number(product.price).toLocaleString('en-BD')}
                    {' · '}
                    Stock: {product.stock_quantity}
                    {' · '}
                    {productImages.filter(
                      (image) => image.product_id === product.id
                    ).length}{' '}
                    photo(s)
                  </small>
                </div>

                <span className="pending-count">{product.status}</span>

                <button
                  className="icon-button"
                  type="button"
                  title="Edit product"
                  aria-label={`Edit ${product.name}`}
                  onClick={() => void openEditModal(product)}
                >
                  <Edit size={16} />
                </button>

                <button
                  className="icon-button"
                  type="button"
                  title="Delete product"
                  aria-label={`Delete ${product.name}`}
                  onClick={() => void handleDelete(product)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div
          className="modal-backdrop"
          onClick={() => {
            if (!saving) closeModal();
          }}
        >
          <div
            className="modal product-management-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="panel-heading">
              <div>
                <div className="eyebrow">UNICRAFT / INVENTORY</div>
                <h2>
                  {editingProduct ? 'Edit product' : 'Add a product'}
                </h2>
              </div>

              <button
                className="icon-button"
                type="button"
                aria-label="Close"
                disabled={saving}
                onClick={closeModal}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <label>
                Product name *
                <input
                  required
                  value={form.name}
                  onChange={(event) =>
                    updateForm('name', event.target.value)
                  }
                  placeholder="e.g. Handmade Clay Vase"
                />
              </label>

              <label>
                Description
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(event) =>
                    updateForm('description', event.target.value)
                  }
                  placeholder="Describe the product..."
                />
              </label>

              {/* Product photo manager */}
              <div
                style={{
                  margin: '18px 0',
                  padding: 16,
                  border: '1px solid #e5ddd2',
                  borderRadius: 12,
                  background: '#faf8f4',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <strong
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <ImagePlus size={18} />
                      Product photos
                    </strong>

                    <small style={{ color: '#847a70' }}>
                      Add multiple photos. The first photo is the main photo.
                    </small>
                  </div>

                  <label
                    className="button button-plain"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      cursor: saving || imageLoading
                        ? 'not-allowed'
                        : 'pointer',
                      opacity: saving || imageLoading ? 0.6 : 1,
                    }}
                  >
                    <Plus size={16} />
                    Choose photos

                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      disabled={saving || imageLoading}
                      onChange={handleImageSelection}
                      style={{ display: 'none' }}
                    />
                  </label>
                </div>

                <p
                  style={{
                    fontSize: 12,
                    color: '#847a70',
                    margin: '10px 0',
                  }}
                >
                  JPG, PNG or WebP · Maximum 5 MB per image.
                </p>

                {imageLoading ? (
                  <p>Loading existing photos...</p>
                ) : imageItems.length === 0 ? (
                  <div
                    style={{
                      padding: '24px 12px',
                      textAlign: 'center',
                      border: '1px dashed #cfc4b6',
                      borderRadius: 10,
                      color: '#847a70',
                    }}
                  >
                    <ImagePlus size={25} />
                    <p style={{ margin: '8px 0 0' }}>
                      No photos added yet.
                    </p>
                    <small>Choose photos to upload.</small>
                  </div>
                ) : (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns:
                        'repeat(auto-fill, minmax(112px, 1fr))',
                      gap: 12,
                      marginTop: 14,
                    }}
                  >
                    {imageItems.map((image, index) => (
                      <div
                        key={
                          image.kind === 'existing'
                            ? image.id
                            : image.key
                        }
                        style={{
                          minWidth: 0,
                          position: 'relative',
                          border: '1px solid #e5ddd2',
                          borderRadius: 10,
                          overflow: 'hidden',
                          background: '#fff',
                        }}
                      >
                        <img
                          src={image.previewUrl}
                          alt={
                            image.kind === 'existing'
                              ? image.alt_text || form.name || 'Product photo'
                              : image.file.name
                          }
                          style={{
                            display: 'block',
                            width: '100%',
                            height: 112,
                            objectFit: 'cover',
                          }}
                        />

                        {index === 0 && (
                          <span
                            style={{
                              position: 'absolute',
                              top: 6,
                              left: 6,
                              padding: '4px 7px',
                              borderRadius: 5,
                              background: '#596b50',
                              color: '#fff',
                              fontSize: 10,
                              fontWeight: 600,
                            }}
                          >
                            Main photo
                          </span>
                        )}

                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 4,
                            padding: 5,
                          }}
                        >
                          <div style={{ display: 'flex', gap: 3 }}>
                            <button
                              type="button"
                              className="icon-button"
                              title="Move photo left"
                              aria-label={`Move photo ${index + 1} earlier`}
                              disabled={saving || imageLoading || index === 0}
                              onClick={() => moveImage(index, -1)}
                            >
                              <ArrowUp size={14} />
                            </button>

                            <button
                              type="button"
                              className="icon-button"
                              title="Move photo right"
                              aria-label={`Move photo ${index + 1} later`}
                              disabled={
                                saving ||
                                imageLoading ||
                                index === imageItems.length - 1
                              }
                              onClick={() => moveImage(index, 1)}
                            >
                              <ArrowDown size={14} />
                            </button>
                          </div>

                          <button
                            type="button"
                            className="icon-button"
                            title="Remove photo"
                            aria-label={`Remove photo ${index + 1}`}
                            disabled={saving || imageLoading}
                            onClick={() => removeImage(index)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>

                        <small
                          style={{
                            display: 'block',
                            padding: '0 7px 7px',
                            color: '#847a70',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                          title={
                            image.kind === 'new'
                              ? image.file.name
                              : image.alt_text || 'Saved product photo'
                          }
                        >
                          {image.kind === 'new'
                            ? image.file.name
                            : image.alt_text || 'Saved photo'}
                        </small>
                      </div>
                    ))}
                  </div>
                )}

                {imageItems.length > 1 && (
                  <small
                    style={{
                      display: 'block',
                      marginTop: 10,
                      color: '#847a70',
                    }}
                  >
                    Use the arrow buttons to change the photo order.
                    The first photo is used as the main product thumbnail.
                  </small>
                )}
              </div>

              <label>
                Product owner
                <select
                  value={form.artist_id}
                  onChange={(event) =>
                    updateForm('artist_id', event.target.value)
                  }
                >
                  <option value="">UniCraft-owned product</option>

                  {artists.map((artist) => (
                    <option
                      key={artist.user_id}
                      value={artist.user_id}
                    >
                      {artist.display_name}
                    </option>
                  ))}
                </select>
              </label>
<div>
  <label>
    Category (optional)
    <select
      value={form.category_id}
      onChange={(event) =>
        updateForm('category_id', event.target.value)
      }
    >
      <option value="">Uncategorized — no category</option>

      {categories.map((category) => (
        <option key={category.id} value={category.id}>
          {category.name}
        </option>
      ))}
    </select>
  </label>

  <button
    type="button"
    className="button button-plain"
    style={{ marginTop: 8 }}
    onClick={() => {
      setShowNewCategory((current) => !current);
      setNewCategoryName('');
      setError('');
    }}
    disabled={saving || categorySaving}
  >
    <Plus size={15} />
    {showNewCategory ? 'Cancel new category' : 'Add new category'}
  </button>

  {showNewCategory && (
    <div
      style={{
        marginTop: 12,
        padding: 14,
        border: '1px solid #e5ddd2',
        borderRadius: 10,
        background: '#faf8f4',
      }}
    >
      <label>
        New category name
        <input
          type="text"
          value={newCategoryName}
          onChange={(event) =>
            setNewCategoryName(event.target.value)
          }
          placeholder="e.g. Handmade Jewellery"
          maxLength={80}
          disabled={categorySaving}
        />
      </label>

      {newCategoryName.trim() && (
        <small style={{ color: '#847a70' }}>
          Category URL: {createSlug(newCategoryName) || 'Enter a valid name'}
        </small>
      )}

      <button
        type="button"
        className="button button-dark"
        style={{ marginTop: 10 }}
        onClick={() => void handleCreateCategory()}
        disabled={categorySaving || !newCategoryName.trim()}
      >
        {categorySaving ? 'Creating...' : 'Create category'}
      </button>
    </div>
  )}
</div>

              <div className="product-form-grid">
                <label>
                  Selling price (৳) *
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={(event) =>
                      updateForm('price', event.target.value)
                    }
                  />
                </label>

                <label>
                  Compare-at price (৳)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.compare_at_price}
                    onChange={(event) =>
                      updateForm('compare_at_price', event.target.value)
                    }
                    placeholder="Optional"
                  />
                </label>
              </div>

              <div className="product-form-grid">
                <label>
                  Stock quantity *
                  <input
                    required
                    type="number"
                    min="0"
                    step="1"
                    value={form.stock_quantity}
                    onChange={(event) =>
                      updateForm('stock_quantity', event.target.value)
                    }
                  />
                </label>

                <label>
                  Status
                  <select
                    value={form.status}
                    onChange={(event) =>
                      updateForm(
                        'status',
                        event.target.value as ProductStatus
                      )
                    }
                  >
                    <option value="draft">Draft</option>
                    <option value="active">Active</option>
                    <option value="archived">Archived</option>
                  </select>
                </label>
              </div>

              <label className="product-form-checkbox">
                <input
                  type="checkbox"
                  checked={form.is_featured}
                  onChange={(event) =>
                    updateForm('is_featured', event.target.checked)
                  }
                />
                Feature this product
              </label>

              <label className="product-form-checkbox">
                <input
                  type="checkbox"
                  checked={form.is_handmade}
                  onChange={(event) =>
                    updateForm('is_handmade', event.target.checked)
                  }
                />
                Handmade product
              </label>

              {error && (
                <p
                  role="alert"
                  style={{
                    color: '#b42318',
                    overflowWrap: 'anywhere',
                  }}
                >
                  {error}
                </p>
              )}

              <div
                style={{
                  display: 'flex',
                  gap: 12,
                  marginTop: 20,
                  flexWrap: 'wrap',
                }}
              >
                <button
                  className="button button-dark"
                  type="submit"
                  disabled={saving || imageLoading}
                >
                  {saving
                    ? 'Saving product and photos...'
                    : editingProduct
                      ? 'Save changes'
                      : 'Add product'}
                </button>

                <button
                  className="button button-plain"
                  type="button"
                  disabled={saving}
                  onClick={closeModal}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
