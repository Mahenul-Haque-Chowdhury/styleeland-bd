"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ProductForm, type AdminProduct } from "@/components/admin/ProductForm";
import { useToast } from "@/components/admin/Toast";

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const [product, setProduct] = useState<AdminProduct | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [groups, setGroups] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [prodRes, catRes, groupRes] = await Promise.all([
          fetch("/api/admin/products"),
          fetch("/api/admin/categories"),
          fetch("/api/admin/groups"),
        ]);
        const prodData = await prodRes.json();
        if (!prodRes.ok) throw new Error(prodData?.error || "Could not load product");
        const found = (prodData.products as AdminProduct[]).find((p) => p.id === id);
        if (!found) {
          toast.push("error", "Product not found");
          router.push("/management/products");
          return;
        }
        setProduct(found);

        const catData = await catRes.json().catch(() => ({ categories: [] }));
        const groupData = await groupRes.json().catch(() => ({ groups: [] }));
        setCategories((catData.categories ?? []).map((c: { name: string }) => c.name));
        setGroups((groupData.groups ?? []).map((g: { name: string }) => g.name));
      } catch (err) {
        toast.push("error", err instanceof Error ? err.message : "Could not load product");
        router.push("/management/products");
      } finally {
        setLoaded(true);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!loaded || !product) return null;

  return <ProductForm mode="edit" product={product} categories={categories} groups={groups} />;
}
