-- Create Crops Table
create table public.crops (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  crop_name text not null,
  area numeric,
  location text,
  sowing_date date,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for Crops
alter table public.crops enable row level security;

-- Policy: Users can only see their own crops
create policy "Users can view own crops" on public.crops
  for select using (auth.uid() = user_id);

-- Policy: Users can insert their own crops
create policy "Users can insert own crops" on public.crops
  for insert with check (auth.uid() = user_id);


-- Create Predictions Table
create table public.predictions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  crop_id uuid references public.crops(id) not null,
  image_url text,
  predicted_disease text,
  confidence numeric,
  severity text,
  recommendation text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for Predictions
alter table public.predictions enable row level security;

-- Policy: Users can view their own predictions
create policy "Users can view own predictions" on public.predictions
  for select using (auth.uid() = user_id);

-- Policy: Users can insert their own predictions
create policy "Users can insert own predictions" on public.predictions
  for insert with check (auth.uid() = user_id);
