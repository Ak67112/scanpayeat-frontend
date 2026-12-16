import React from 'react';
import { Mail, Store, ArrowUpRight } from 'lucide-react';
import { TN_CITIES } from '../../lib/tnCities';

export default function Footer() {
  return (
    <footer className="hidden md:block bg-[#0B1410] text-stone-300 border-t border-emerald-950/60 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10">
          {/* Brand */}
          <div className="md:col-span-5 space-y-3.5">
            <a href="/" className="inline-flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-white p-1 flex items-center justify-center shadow-sm">
                <img
                  src="/logo-icon.png"
                  alt="Hotel Kada"
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="text-xl font-black tracking-tight text-white">
                Hotel Kada
              </span>
            </a>
            <p className="text-xs text-stone-400 leading-relaxed max-w-sm">
              Order ahead for fast pickup, reserve a table, or scan at your table and pay after your meal — always at direct hotel prices.
            </p>
            <a
              href="mailto:contact@hotelkada.com"
              className="inline-flex items-center gap-2 text-xs font-medium text-stone-300 hover:text-emerald-400 transition"
            >
              <Mail className="w-3.5 h-3.5 text-emerald-400" />
              <span>contact@hotelkada.com</span>
            </a>
          </div>

          {/* For Diners */}
          <div className="md:col-span-3">
            <h4 className="text-[11px] font-bold uppercase text-stone-400 tracking-widest mb-3.5">
              For Diners
            </h4>
            <ul className="space-y-2.5 text-xs font-medium text-stone-300">
              <li>
                <a href="/#hotels-list" className="hover:text-white transition">
                  Browse Hotels
                </a>
              </li>
              <li>
                <a href="/search" className="hover:text-white transition">
                  Search Dishes
                </a>
              </li>
              <li>
                <a href="/my-orders" className="hover:text-white transition">
                  Track Order
                </a>
              </li>
              <li>
                <a href="/login" className="hover:text-white transition">
                  Sign in
                </a>
              </li>
            </ul>
          </div>

          {/* For Hotels */}
          <div className="md:col-span-4">
            <h4 className="text-[11px] font-bold uppercase text-stone-400 tracking-widest mb-3.5">
              For Restaurants &amp; Cafes
            </h4>
            <ul className="space-y-2.5 text-xs font-medium text-stone-300">
              <li>
                <a
                  href="/partner"
                  className="inline-flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 font-semibold transition"
                >
                  <Store className="w-3.5 h-3.5" />
                  <span>Partner with us</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </li>
              <li>
                <a href="/shopkeeper/login" className="hover:text-white transition">
                  Kitchen &amp; Staff Login
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 mt-8 pt-5">
          <p className="text-[11px] font-bold uppercase tracking-widest text-stone-500 mb-2.5">
            Serving Tamil Nadu
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-stone-400">
            {TN_CITIES.map((city) => (
              <a
                key={city.slug}
                href={`/tamil-nadu/${city.slug}`}
                className="hover:text-emerald-400 transition"
              >
                {city.name}
              </a>
            ))}
          </div>
        </div>

        <div className="border-t border-white/10 mt-6 pt-6 flex items-center justify-between text-xs text-stone-500">
          <p>© {new Date().getFullYear()} Hotel Kada. All rights reserved.</p>
          <p className="text-stone-400 font-medium">
            Direct hotel prices • Zero extra app fees
          </p>
        </div>
      </div>
    </footer>
  );
}
