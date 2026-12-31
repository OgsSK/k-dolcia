-- Taux par boutique + capture du paiement de commission

alter table public.stores
  add column if not exists commission_rate numeric
    check (commission_rate is null or (commission_rate >= 0 and commission_rate <= 100));

alter table public.commission_payments
  add column if not exists proof_path text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('commission-proofs', 'commission-proofs', false, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'])
on conflict (id) do nothing;

drop policy if exists "Seller upload commission-proofs" on storage.objects;
create policy "Seller upload commission-proofs" on storage.objects for insert to authenticated
  with check (bucket_id = 'commission-proofs' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Owner read commission-proofs" on storage.objects;
create policy "Owner read commission-proofs" on storage.objects for select to authenticated
  using (bucket_id = 'commission-proofs' and (owner = auth.uid() or public.is_admin()));

drop policy if exists "Owner delete commission-proofs" on storage.objects;
create policy "Owner delete commission-proofs" on storage.objects for delete to authenticated
  using (bucket_id = 'commission-proofs' and owner = auth.uid());
