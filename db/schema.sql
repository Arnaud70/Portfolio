CREATE TABLE IF NOT EXISTS portfolio_projects (
  repo_name TEXT PRIMARY KEY,
  repo_id BIGINT,
  visible BOOLEAN NOT NULL DEFAULT FALSE,
  display_order INTEGER NOT NULL DEFAULT 0,
  custom_title TEXT,
  custom_description TEXT,
  category TEXT NOT NULL DEFAULT 'web' CHECK (category IN ('web', 'mobile', 'desktop', 'design')),
  status TEXT NOT NULL DEFAULT 'in-progress' CHECK (status IN ('live', 'in-progress', 'archived', 'concept')),
  demo_url TEXT,
  image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_portfolio_projects_visible_order
  ON portfolio_projects (visible, display_order ASC, updated_at DESC);

CREATE TABLE IF NOT EXISTS portfolio_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  content JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO portfolio_projects (
  repo_name,
  visible,
  display_order,
  custom_title,
  custom_description,
  category,
  status
) VALUES
  (
    'EDOTEAM-BACK',
    TRUE,
    0,
    'EDOTEAM — Plateforme de mise en relation',
    'Plateforme web de mise en relation géo-indexée entre clients et prestataires de services informels au Togo.',
    'web',
    'in-progress'
  ),
  (
    'Portfolio',
    TRUE,
    1,
    'Portfolio personnel',
    'Portfolio professionnel construit avec React, Vite et TypeScript.',
    'web',
    'live'
  )
ON CONFLICT (repo_name) DO NOTHING;
