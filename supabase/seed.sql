-- Optional sample mods for testing your ONEADIE catalog right after setup.
-- Run this only if you want sample entries; you can delete or edit them inside /vault-admin.

insert into public.mods (
  slug,
  title,
  short_description,
  mc_version,
  tags,
  preview_url,
  youtube_url,
  download_url,
  no_ads_url,
  virustotal_url,
  sha256,
  file_size,
  downloads,
  is_published
)
values
  (
    'singularity-tnt',
    'Singularity TNT',
    'Spawns a collapsing gravitational black hole that rips chunks apart and launches debris into orbit before detonating.',
    'Fabric 1.21+',
    array['Destruction', 'Visuals'],
    '/images/mods/singularity-tnt.svg',
    'https://www.youtube.com/shorts/dQw4w9WgXcQ',
    'https://lootlabs.gg/',
    'https://ko-fi.com/',
    'https://www.virustotal.com/gui/home/upload',
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    '1.8 MB',
    42810,
    true
  ),
  (
    'cyber-warden-boss',
    'Cyber Warden Protocol',
    'Overhauls the Deep Dark with a 3-phase neon mech-warden boss featuring railgun sonic booms and custom boss bar shaders.',
    'Fabric 1.21.1',
    array['Bosses', 'Challenges'],
    '/images/mods/cyber-warden.svg',
    'https://www.youtube.com/shorts/dQw4w9WgXcQ',
    'https://lootlabs.gg/',
    'https://ko-fi.com/',
    'https://www.virustotal.com/gui/home/upload',
    '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
    '3.4 MB',
    31450,
    true
  ),
  (
    'crimson-meteor-protocol',
    '100 Meteors Every Minute',
    'Every 60 seconds an apocalyptic plasma meteor locks onto your coordinates. Survive the crater storm and beat the Ender Dragon.',
    'Fabric 1.20.4',
    array['Challenges', 'Destruction'],
    '/images/mods/crimson-meteor.svg',
    'https://www.youtube.com/shorts/dQw4w9WgXcQ',
    'https://lootlabs.gg/',
    null,
    'https://www.virustotal.com/gui/home/upload',
    '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
    '920 KB',
    19640,
    true
  ),
  (
    'neon-kinetic-trails',
    'Kinetic Cyber Trails',
    'Ultra-lightweight client-side shader trails, critical hit shockwaves, and elytra sonic rings built for high-FPS Shorts recording.',
    'Fabric 1.21+',
    array['Visuals'],
    '/images/mods/kinetic-trails.svg',
    'https://www.youtube.com/shorts/dQw4w9WgXcQ',
    'https://lootlabs.gg/',
    'https://ko-fi.com/',
    'https://www.virustotal.com/gui/home/upload',
    'd4735e3a265e16eee03f59718b9b5d03019c07d8b6c51f90da3a666eec13ab35',
    '640 KB',
    27915,
    true
  )
on conflict (slug) do nothing;

update public.site_stats
set total_visitors = greatest(total_visitors, 84320),
    total_downloads = greatest(total_downloads, 121815),
    updated_at = now()
where id = 1;
