import React, { useState, useEffect, useRef } from "react";
import { Star, Quote, ChevronLeft, ChevronRight } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Navigation, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

const reviews = [
  {
    id: 1,
    name: "Habeebur Rahman",
    role: "Customer, Vaniyambadi",
    avatar: "HR",
    rating: 5,
    review:
      "The window mosquito nets are very convenient and fit perfectly. They keep the insects out while allowing fresh air into the home. The installation was neat and professional.",
    project: "Window Mosquito Net",
    color: "from-[#0c5940] to-[#094230]",
  },
  {
    id: 2,
    name: "Vignesh",
    role: "Customer, Tirupattur",
    avatar: "V",
    rating: 5,
    review:
      "Very happy with the mosquito net door. It is easy to use, looks neat, and has made our home much more comfortable. Good quality and clean installation.",
    project: "Mosquito Net Door",
    color: "from-[#081A59] to-[#13328D]",
  },
  {
    id: 3,
    name: "Anand",
    role: "Customer, Bargur Kappalvadi",
    avatar: "A",
    rating: 5,
    review:
      "The UPVC sliding window quality is very good. The sliding operation is smooth and the finish looks excellent. The installation team also completed the work neatly.",
    project: "UPVC Sliding Window",
    color: "from-[#0c5940] to-[#38B6FF]",
  },
  {
    id: 4,
    name: "Parthiban",
    role: "Customer, Bargur Kappalvadi",
    avatar: "P",
    rating: 5,
    review:
      "We are satisfied with the UPVC sliding windows. They look modern and are easy to operate. The overall fitting and finishing were done very well.",
    project: "UPVC Sliding Window",
    color: "from-[#13328D] to-[#0c5940]",
  },
  {
    id: 5,
    name: "Sandhiya",
    role: "Customer, Krishnagiri",
    avatar: "S",
    rating: 5,
    review:
      "The window mosquito nets are a great addition to our home. They are simple to use and help keep mosquitoes and insects outside while letting fresh air in.",
    project: "Window Mosquito Net",
    color: "from-[#0c5940] to-[#081A59]",
  },
  {
    id: 6,
    name: "Raja",
    role: "Customer, Krishnagiri",
    avatar: "R",
    rating: 5,
    review:
      "Good quality UPVC sliding windows with a smooth finish. The team explained the product clearly and completed the installation properly.",
    project: "UPVC Sliding Window",
    color: "from-[#081A59] to-[#0c5940]",
  },
  {
    id: 7,
    name: "Ajith Kumar",
    role: "Customer, Uthangarai",
    avatar: "AK",
    rating: 5,
    review:
      "The mosquito net door is very useful for our home. It is easy to operate and the fitting looks clean. Overall, a very good experience.",
    project: "Mosquito Net Door",
    color: "from-[#0c5940] to-[#094230]",
  },
  {
    id: 8,
    name: "Kasi",
    role: "Customer, Kurumberi",
    avatar: "K",
    rating: 5,
    review:
      "Very satisfied with the window mosquito net installation. The fitting is neat and the net works well for keeping insects outside.",
    project: "Window Mosquito Net",
    color: "from-[#081A59] to-[#13328D]",
  },
  {
    id: 9,
    name: "Kamaraj",
    role: "Customer, Singarapettai",
    avatar: "K",
    rating: 5,
    review:
      "The UPVC sliding window looks great and operates smoothly. The installation was completed neatly and the overall finish is impressive.",
    project: "UPVC Sliding Window",
    color: "from-[#0c5940] to-[#38B6FF]",
  },
  {
    id: 10,
    name: "Rajkumar",
    role: "Customer, Gandhi Nagar",
    avatar: "RK",
    rating: 5,
    review:
      "The blinds have given our room a clean and modern look. They are easy to adjust and provide good control over light and privacy.",
    project: "Window Blinds",
    color: "from-[#13328D] to-[#0c5940]",
  },
  {
    id: 11,
    name: "Nandha Kumar",
    role: "Customer, Dharmapuri",
    avatar: "NK",
    rating: 5,
    review:
      "The mosquito net installation was neat and well-fitted. It is convenient to use and has made our windows much more comfortable for everyday use.",
    project: "Window Mosquito Net",
    color: "from-[#0c5940] to-[#081A59]",
  },
  {
    id: 12,
    name: "Thangaraj",
    role: "Customer, Dharmapuri",
    avatar: "T",
    rating: 5,
    review:
      "Good quality mosquito net door with a neat finish. The installation team was professional and completed the work properly.",
    project: "Mosquito Net Door",
    color: "from-[#081A59] to-[#0c5940]",
  },
  {
    id: 13,
    name: "Thennarasu",
    role: "Customer, Harur",
    avatar: "T",
    rating: 5,
    review:
      "The UPVC sliding windows are smooth, attractive, and easy to maintain. Very happy with the quality and installation.",
    project: "UPVC Sliding Window",
    color: "from-[#0c5940] to-[#094230]",
  },
  {
    id: 14,
    name: "Mohammed Irfan",
    role: "Customer, Ambur",
    avatar: "MI",
    rating: 5,
    review:
      "The window mosquito nets were fitted perfectly and look neat. They provide good protection from insects without blocking fresh air.",
    project: "Window Mosquito Net",
    color: "from-[#081A59] to-[#13328D]",
  },
  {
    id: 15,
    name: "Padmanaban",
    role: "Customer, Vaniyambadi",
    avatar: "P",
    rating: 5,
    review:
      "Very happy with the UPVC sliding window installation. The windows slide smoothly and the finishing is clean and professional.",
    project: "UPVC Sliding Window",
    color: "from-[#0c5940] to-[#38B6FF]",
  },
  {
    id: 16,
    name: "Kamal",
    role: "Customer, Alangayam",
    avatar: "K",
    rating: 5,
    review:
      "The mosquito net door is convenient and looks good with our home. The fitting was done neatly and the product is easy to use.",
    project: "Mosquito Net Door",
    color: "from-[#13328D] to-[#0c5940]",
  },
  {
    id: 17,
    name: "Pradeep",
    role: "Customer, Thiruvannamalai",
    avatar: "P",
    rating: 5,
    review:
      "The UPVC sliding windows have a modern appearance and smooth operation. The overall quality and finishing are very good.",
    project: "UPVC Sliding Window",
    color: "from-[#0c5940] to-[#081A59]",
  },
  {
    id: 18,
    name: "Dhanuja",
    role: "Customer, Natramballi",
    avatar: "D",
    rating: 5,
    review:
      "The blinds look elegant and have improved the appearance of our room. They are easy to operate and provide good privacy.",
    project: "Window Blinds",
    color: "from-[#081A59] to-[#0c5940]",
  },
  {
    id: 19,
    name: "Divya",
    role: "Customer, Uthangarai",
    avatar: "D",
    rating: 5,
    review:
      "The window mosquito nets are very useful and neatly installed. We can keep the windows open for fresh air without worrying about insects.",
    project: "Window Mosquito Net",
    color: "from-[#0c5940] to-[#094230]",
  },
  {
    id: 20,
    name: "Sivagami",
    role: "Customer, Singarapettai",
    avatar: "S",
    rating: 5,
    review:
      "The mosquito net door is easy to operate and the fitting is very neat. We are happy with the overall quality and finish.",
    project: "Mosquito Net Door",
    color: "from-[#081A59] to-[#13328D]",
  },
  {
    id: 21,
    name: "Naveen Kumar",
    role: "Customer, Tiruppatur",
    avatar: "NK",
    rating: 5,
    review:
      "The UPVC sliding windows are well-finished and operate smoothly. The installation was handled professionally from start to finish.",
    project: "UPVC Sliding Window",
    color: "from-[#0c5940] to-[#38B6FF]",
  },
  {
    id: 22,
    name: "Prasanth",
    role: "Customer, Tirupattur",
    avatar: "P",
    rating: 5,
    review:
      "Very good experience with the mosquito net installation. The product looks neat and works well for everyday use.",
    project: "Window Mosquito Net",
    color: "from-[#13328D] to-[#0c5940]",
  },
  {
    id: 23,
    name: "Ganesh",
    role: "Customer, Dharmapuri",
    avatar: "G",
    rating: 5,
    review:
      "The UPVC sliding windows have a clean modern look and smooth sliding action. The fitting and finishing were done very well.",
    project: "UPVC Sliding Window",
    color: "from-[#0c5940] to-[#081A59]",
  },
  {
    id: 24,
    name: "Kowarthani",
    role: "Customer, Krishnagiri",
    avatar: "K",
    rating: 5,
    review:
      "The blinds look beautiful and give us better control over sunlight and privacy. The installation was neat and the final result looks excellent.",
    project: "Window Blinds",
    color: "from-[#081A59] to-[#0c5940]",
  },
  {
    id: 25,
    name: "Kannan",
    role: "Customer, Hosur",
    avatar: "K",
    rating: 5,
    review:
      "Very satisfied with the UPVC sliding windows. They are smooth to operate, look stylish, and the installation quality is excellent.",
    project: "UPVC Sliding Window",
    color: "from-[#0c5940] to-[#094230]",
  },
  {
    id: 26,
    name: "Panimukilini",
    role: "Customer, Pappirettipatti",
    avatar: "P",
    rating: 5,
    review:
      "The window mosquito nets are neatly fitted and easy to use. They allow fresh air into the home while helping keep insects outside.",
    project: "Window Mosquito Net",
    color: "from-[#081A59] to-[#13328D]",
  },
  {
    id: 27,
    name: "Krithika",
    role: "Customer, Thiruvannamalai",
    avatar: "K",
    rating: 5,
    review:
      "The blinds have added a nice finishing touch to our interiors. They are easy to operate and provide good light and privacy control.",
    project: "Window Blinds",
    color: "from-[#0c5940] to-[#38B6FF]",
  },
  {
    id: 28,
    name: "Palani",
    role: "Customer, Harur",
    avatar: "P",
    rating: 5,
    review:
      "Good quality mosquito net door with proper fitting. It is convenient for daily use and the installation was completed neatly.",
    project: "Mosquito Net Door",
    color: "from-[#13328D] to-[#0c5940]",
  },
  {
    id: 29,
    name: "Manikandan",
    role: "Customer, Dharmapuri",
    avatar: "M",
    rating: 5,
    review:
      "The UPVC sliding windows look premium and work smoothly. The team did a clean installation and the overall result is very good.",
    project: "UPVC Sliding Window",
    color: "from-[#0c5940] to-[#081A59]",
  },
  {
    id: 30,
    name: "Rajan",
    role: "Customer, Kanthali",
    avatar: "R",
    rating: 5,
    review:
      "The window mosquito nets were installed neatly and fit the windows perfectly. Very convenient and useful for our home.",
    project: "Window Mosquito Net",
    color: "from-[#081A59] to-[#0c5940]",
  },
  {
    id: 31,
    name: "Prabhakaran",
    role: "Customer, Kanthali",
    avatar: "P",
    rating: 5,
    review:
      "The mosquito net door is practical and has a neat appearance. The fitting was done properly and the product is easy to operate.",
    project: "Mosquito Net Door",
    color: "from-[#0c5940] to-[#094230]",
  },
  {
    id: 32,
    name: "Thenkoli",
    role: "Customer, Alangaiyam",
    avatar: "T",
    rating: 5,
    review:
      "Very happy with the UPVC sliding window. The sliding movement is smooth and the finish gives the room a modern appearance.",
    project: "UPVC Sliding Window",
    color: "from-[#081A59] to-[#13328D]",
  },
  {
    id: 33,
    name: "Irfan",
    role: "Customer, Ambur",
    avatar: "I",
    rating: 5,
    review:
      "The blinds were installed neatly and look very good. They make it easier to manage sunlight and privacy in the room.",
    project: "Window Blinds",
    color: "from-[#0c5940] to-[#38B6FF]",
  },
  {
    id: 34,
    name: "Sangeetha",
    role: "Customer, Tirupattur",
    avatar: "S",
    rating: 5,
    review:
      "The mosquito nets are a very useful addition to our windows. The fitting is neat and they are simple to use every day.",
    project: "Window Mosquito Net",
    color: "from-[#13328D] to-[#0c5940]",
  },
  {
    id: 35,
    name: "Haneesh",
    role: "Customer, Thiruvannamalai",
    avatar: "H",
    rating: 5,
    review:
      "The UPVC sliding windows have a great finish and smooth operation. The installation team completed the work neatly and professionally.",
    project: "UPVC Sliding Window",
    color: "from-[#0c5940] to-[#081A59]",
  },
  {
    id: 36,
    name: "Vishwanathan",
    role: "Customer, Bargur",
    avatar: "V",
    rating: 5,
    review:
      "The mosquito net door is well-fitted and convenient to use. It looks neat and works very well for our home.",
    project: "Mosquito Net Door",
    color: "from-[#081A59] to-[#0c5940]",
  },
  {
    id: 37,
    name: "Navya",
    role: "Customer, Nattrampalli",
    avatar: "N",
    rating: 5,
    review:
      "The blinds have improved the look of our room and provide good control over sunlight. Very happy with the fitting and finish.",
    project: "Window Blinds",
    color: "from-[#0c5940] to-[#094230]",
  },
  {
    id: 38,
    name: "Mohan",
    role: "Customer, Vaniyambadi",
    avatar: "M",
    rating: 5,
    review:
      "The UPVC sliding windows are smooth and look modern. The fitting was done properly and the overall quality is very good.",
    project: "UPVC Sliding Window",
    color: "from-[#081A59] to-[#13328D]",
  },
  {
    id: 39,
    name: "Krishnamoorthi",
    role: "Customer, Harur",
    avatar: "K",
    rating: 5,
    review:
      "The window mosquito net is neatly fitted and easy to use. It is a simple and effective solution for keeping insects outside.",
    project: "Window Mosquito Net",
    color: "from-[#0c5940] to-[#38B6FF]",
  },
  {
    id: 40,
    name: "Saraswathi",
    role: "Customer, Tirupattur",
    avatar: "S",
    rating: 5,
    review:
      "Very satisfied with the mosquito net installation. The fitting looks clean, the net is easy to use, and it works well for our windows.",
    project: "Window Mosquito Net",
    color: "from-[#13328D] to-[#0c5940]",
  },
];
const StarRating = ({ rating }) => (
  <div className="flex gap-0.5">
    {[1, 2, 3, 4, 5].map((s) => (
      <Star
        key={s}
        size={16}
        className={s <= rating ? "fill-amber-400 text-amber-400" : "text-gray-200"}
      />
    ))}
  </div>
);

const HomeReviews = () => {
  const prevRef = useRef(null);
  const nextRef = useRef(null);

  return (
    <section className="py-20 overflow-hidden relative" style={{ background: "linear-gradient(135deg, #081A59 0%, #0c5940 100%)" }}>

      {/* Background decoration */}
      <div className="absolute inset-0 opacity-5 pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle, white 1px, transparent 1px)`,
          backgroundSize: "36px 36px",
        }}
      />
      <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-white/5 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-white/5 blur-3xl pointer-events-none" />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">

        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-6 mb-14">
          <div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 mb-4">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
              <span className="text-xs font-black tracking-widest text-white/70 uppercase">Client Reviews</span>
            </div>
            <h2 className="text-4xl sm:text-5xl font-black text-white leading-tight">
              Loved by <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-[#38B6FF]">500+</span> Clients
            </h2>
            <p className="text-white/50 mt-3 text-sm max-w-md">
              Hear from homeowners, architects and developers who trust Ozone for their premium fitment needs.
            </p>
          </div>

          {/* Overall rating */}
          <div className="shrink-0 flex flex-col items-center bg-white/10 border border-white/15 backdrop-blur-md rounded-2xl px-8 py-5 gap-1">
            <span className="text-5xl font-black text-white">4.9</span>
            <StarRating rating={5} />
            <span className="text-white/50 text-xs font-semibold mt-1">Based on 500+ reviews</span>
          </div>
        </div>

        {/* Swiper */}
        <div className="relative">
          <Swiper
            modules={[Autoplay, Navigation, Pagination]}
            spaceBetween={24}
            loop={true}
            autoplay={{ delay: 4000, disableOnInteraction: false }}
            navigation={{ prevEl: prevRef.current, nextEl: nextRef.current }}
            onBeforeInit={(swiper) => {
              swiper.params.navigation.prevEl = prevRef.current;
              swiper.params.navigation.nextEl = nextRef.current;
            }}
            pagination={{ clickable: true, dynamicBullets: true }}
            breakpoints={{
              320: { slidesPerView: 1 },
              640: { slidesPerView: 2 },
              1024: { slidesPerView: 3 },
            }}
            className="pb-12"
          >
            {reviews.map((r) => (
              <SwiperSlide key={r.id}>
                <div className="group bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/15 hover:border-white/30 rounded-3xl p-7 flex flex-col gap-5 h-full transition-all duration-400 hover:-translate-y-2 hover:shadow-2xl hover:shadow-black/30">

                  {/* Quote icon */}
                  <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-white/40 group-hover:text-amber-400 group-hover:bg-amber-400/10 transition-all">
                    <Quote size={18} />
                  </div>

                  {/* Review text */}
                  <p className="text-white/75 text-sm leading-relaxed flex-1">
                    "{r.review}"
                  </p>

                  {/* Rating */}
                  <StarRating rating={r.rating} />

                  {/* Project tag */}
                  <div className="text-[11px] font-bold text-white/40 uppercase tracking-widest border-t border-white/10 pt-4">
                    📍 {r.project}
                  </div>

                  {/* Author */}
                  <div className="flex items-center gap-3">
                    <div className={`w-11 h-11 rounded-full bg-gradient-to-br ${r.color} flex items-center justify-center text-white text-sm font-black shadow-lg`}>
                      {r.avatar}
                    </div>
                    <div>
                      <p className="text-white font-bold text-sm">{r.name}</p>
                      <p className="text-white/50 text-xs">{r.role}</p>
                    </div>
                    {/* Verified badge */}
                    <div className="ml-auto flex items-center gap-1 bg-emerald-400/15 border border-emerald-400/25 text-emerald-300 text-[10px] font-bold px-2 py-1 rounded-full">
                      ✓ Verified
                    </div>
                  </div>

                </div>
              </SwiperSlide>
            ))}
          </Swiper>

          {/* Custom Nav Buttons */}
          <button
            ref={prevRef}
            className="absolute left-0 top-1/2 -translate-y-8 -translate-x-4 z-10 w-11 h-11 bg-white/15 hover:bg-white/30 border border-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white transition-all duration-300 hover:scale-110 hidden lg:flex"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            ref={nextRef}
            className="absolute right-0 top-1/2 -translate-y-8 translate-x-4 z-10 w-11 h-11 bg-white/15 hover:bg-white/30 border border-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white transition-all duration-300 hover:scale-110 hidden lg:flex"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        {/* Bottom trust bar */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { val: "500+", label: "Happy Clients" },
            { val: "4.9★", label: "Average Rating" },
            { val: "15+", label: "Years Trusted" },
            { val: "100%", label: "Verified Reviews" },
          ].map((item, i) => (
            <div key={i} className="text-center bg-white/8 border border-white/10 rounded-2xl py-4 px-3 backdrop-blur-sm">
              <div className="text-2xl font-black text-white">{item.val}</div>
              <div className="text-white/50 text-xs font-semibold uppercase tracking-wider mt-1">{item.label}</div>
            </div>
          ))}
        </div>

      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .swiper-pagination-bullet { background: rgba(255,255,255,0.4); }
        .swiper-pagination-bullet-active { background: #06C167; }
      `}} />
    </section>
  );
};

export default HomeReviews;
