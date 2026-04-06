import { useState, useEffect } from "react";
import { useParams, useNavigate, Link, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  Eye,
  Tag,
  Package,
  ChevronRight,
  Building2,
  ShoppingCart,
  Share2,
} from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { Separator } from "@/shared/ui/separator";
import { Skeleton } from "@/shared/ui/skeleton";
import { fetchProductById, type IProduct } from "@/entities/product";


const formatPrice = (price: number): string =>
  new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
  }).format(price);

const ProductPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [product, setProduct] = useState<IProduct | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setIsLoading(true);
    const fromNav = (location.state as { product?: IProduct } | null)?.product;
    if (fromNav && fromNav.id === id) {
      setProduct(fromNav);
      setIsLoading(false);
      return;
    }
    fetchProductById(id)
      .then(setProduct)
      .finally(() => setIsLoading(false));
  }, [id, location.state]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-6">
        <Skeleton className="h-8 w-64 rounded-lg" />
        <div className="grid gap-8 md:grid-cols-2">
          <Skeleton className="h-80 rounded-2xl" />
          <div className="space-y-4">
            <Skeleton className="h-6 w-full rounded-lg" />
            <Skeleton className="h-6 w-3/4 rounded-lg" />
            <Skeleton className="h-10 w-40 rounded-lg" />
            <Skeleton className="h-20 w-full rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center">
        <p className="text-lg font-medium text-foreground">Товар не найден</p>
        <Button variant="ghost" onClick={() => navigate(-1)} className="mt-4 gap-2">
          <ArrowLeft className="h-4 w-4" />
          Назад
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="rounded-xl">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Link to="/catalog" className="transition-colors hover:text-foreground">Каталог</Link>
          {product.categoryPath.map((segment, i) => (
            <span key={i} className="flex items-center gap-1.5">
              <ChevronRight className="h-3 w-3" />
              <span className={i === product.categoryPath.length - 1 ? "text-foreground" : ""}>
                {segment}
              </span>
            </span>
          ))}
        </nav>
      </div>

      <div className="grid gap-8 md:grid-cols-5">
        <div className="md:col-span-2">
          <div className="flex aspect-square items-center justify-center rounded-2xl border border-border/40 bg-secondary/30">
            <Package className="h-24 w-24 text-muted-foreground/30" />
          </div>
        </div>

        <div className="space-y-5 md:col-span-3">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="rounded-lg">{product.sku}</Badge>
              {product.inStock && (
                <Badge className="rounded-lg bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20">
                  В наличии
                </Badge>
              )}
            </div>
            <h1 className="text-2xl font-bold text-foreground md:text-3xl">{product.name}</h1>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-foreground">{formatPrice(product.price)}</span>
            <span className="text-base text-muted-foreground">/ {product.unit}</span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Eye className="h-4 w-4" />
              {product.views} просмотров
            </span>
            <span className="flex items-center gap-1.5">
              <Tag className="h-4 w-4" />
              {product.offersCount} предложений
            </span>
          </div>

          <div className="flex gap-3">
            <Button className="flex-1 gap-2 rounded-xl py-5 text-base" size="lg">
              <ShoppingCart className="h-5 w-5" />
              Добавить в заказ
            </Button>
            <Button variant="outline" size="lg" className="rounded-xl px-4">
              <Share2 className="h-5 w-5" />
            </Button>
          </div>

          <Separator />

          <div>
            <h2 className="mb-2 text-sm font-medium text-foreground">Описание</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">{product.description}</p>
          </div>

          <Separator />

          <div className="rounded-xl border border-border/40 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary">
                <Building2 className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">{product.supplierName}</p>
                <p className="text-xs text-muted-foreground">Поставщик</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductPage;
