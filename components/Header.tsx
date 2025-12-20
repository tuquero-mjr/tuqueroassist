import Link from 'next/link';

export default function Header() {
  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50 backdrop-blur-sm bg-white/95">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href="/select" className="flex items-center space-x-3 group">
            <img
              src="/logo.png"
              alt="Tuquero & Co."
              className="h-12 w-auto object-contain"
            />
          </Link>
        </div>
      </div>
    </header>
  );
}

