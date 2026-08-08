
create policy "public view catalogue images" on storage.objects for select to anon, authenticated
  using (bucket_id in ('product-images','category-images'));
create policy "admins upload catalogue images" on storage.objects for insert to authenticated
  with check (bucket_id in ('product-images','category-images') and public.is_admin());
create policy "admins update catalogue images" on storage.objects for update to authenticated
  using (bucket_id in ('product-images','category-images') and public.is_admin())
  with check (bucket_id in ('product-images','category-images') and public.is_admin());
create policy "admins delete catalogue images" on storage.objects for delete to authenticated
  using (bucket_id in ('product-images','category-images') and public.is_admin());
