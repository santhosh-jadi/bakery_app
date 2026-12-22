import { Link } from 'react-router-dom';

export default function CategoryCard({ category }) {
  return (
    <Link to={`/menu?category=${category.slug}`} className="group block text-center">
      <div className="aspect-square overflow-hidden rounded-2xl border border-cocoa/10 bg-cream shadow-soft transition group-hover:border-bakery-orange/40 group-hover:shadow-card">
        <img
          src={category.image_url}
          alt={category.name}
          loading="lazy"
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
      </div>
      <p className="mt-2.5 text-sm font-semibold text-cocoa group-hover:text-bakery-orange">
        {category.name}
      </p>
    </Link>
  );
}
