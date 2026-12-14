"use client";

import { useEffect, useState } from "react";
import { ProductForm } from "@/components/admin/ProductForm";

export default function NewProductPage() {
  const [categories, setCategories] = useState<string[]>([]);
  const [groups, setGroups] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      const [catRes, groupRes] = await Promise.all([fetch("/api/admin/categories"), fetch("/api/admin/groups")]);
      const catData = await catRes.json().catch(() => ({ categories: [] }));
      const groupData = await groupRes.json().catch(() => ({ groups: [] }));
      setCategories((catData.categories ?? []).map((c: { name: string }) => c.name));
      setGroups((groupData.groups ?? []).map((g: { name: string }) => g.name));
      setLoaded(true);
    })();
  }, []);

  if (!loaded) return null;

  return <ProductForm mode="create" categories={categories} groups={groups} />;
}
