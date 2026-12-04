import Image from 'next/image';
import registry from '../../public/brand/manifest.json';

type BrandAsset = {
  path: string;
  alt: string;
};

type Manifest = {
  logo: BrandAsset;
  mascot: BrandAsset;
};

const assets = registry as Manifest;

export function Brand({
  mascot = false,
  width,
  height,
  className,
  priority,
}: {
  mascot?: boolean;
  width?: number;
  height?: number;
  className?: string;
  priority?: boolean;
}) {
  const asset = mascot ? assets.mascot : assets.logo;
  const resolvedWidth = width ?? (mascot ? 300 : 60);
  const resolvedHeight = height ?? (mascot ? 250 : 60);

  return (
    <Image
      src={asset.path}
      alt={asset.alt}
      width={resolvedWidth}
      height={resolvedHeight}
      priority={priority}
      className={className ?? (mascot ? 'mascot' : 'brand-mark')}
    />
  );
}
