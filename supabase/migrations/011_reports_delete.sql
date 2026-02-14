-- レポート: 作成者は削除可能

create policy "reports_delete_author" on public.reports for delete using (auth.uid() = author_id);
