-- Set the project upload size limit separately. Only release cleared, public media.
insert into storage.buckets(id,name,public,allowed_mime_types)
values('drama','drama',true,array['video/mp4','text/vtt'])
on conflict(id) do nothing;
