import React, { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const CoffeeScroll = () => {
    const canvasRef = useRef(null);
    const containerRef = useRef(null);
    const [images, setImages] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [progress, setProgress] = useState(0);
    const particlesRef = useRef([]);

    // Upscaled images - 80 frames (000 to 079)
    const frameCount = 80;
    const currentFrame = (index) =>
        `/sequence/Product_reveal_exploded_202604031518_${(index).toString().padStart(3, '0')}.jpg`;

    // Particle class for Reactive Steam
    class Particle {
        constructor(canvasWidth, canvasHeight) {
            this.reset(canvasWidth, canvasHeight);
        }

        reset(w, h) {
            this.x = w / 2 + (Math.random() - 0.5) * 120;
            this.y = h * 0.72 + (Math.random() * 60);
            this.size = Math.random() * 60 + 30; // Larger, softer steam
            this.speedX = (Math.random() - 0.5) * 1.8;
            this.speedY = -(Math.random() * 2.5 + 1);
            this.opacity = Math.random() * 0.2 + 0.05;
            this.life = 1;
            this.decay = Math.random() * 0.004 + 0.002;
        }

        update(scrollVelocity) {
            this.x += this.speedX;
            // Velocity sensitivity: faster upward movement on scroll
            this.y += this.speedY - (Math.abs(scrollVelocity) * 0.25);
            this.life -= this.decay;
            if (this.life <= 0) return false;
            return true;
        }

        draw(ctx) {
            ctx.beginPath();
            const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size);
            gradient.addColorStop(0, `rgba(255, 255, 255, ${this.opacity * this.life})`);
            gradient.addColorStop(0.5, `rgba(220, 220, 225, ${this.opacity * 0.4 * this.life})`);
            gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = gradient;
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // Preloading Logic
    useEffect(() => {
        const loadImages = async () => {
            const loadedImages = [];
            let loadedCount = 0;

            const loadImage = (index) => {
                return new Promise((resolve) => {
                    const img = new Image();
                    img.src = currentFrame(index);
                    img.onerror = () => {
                        console.error(`Failed to load frame: ${index}`);
                        loadedCount++; // Increment anyway to allow loading bar to finish
                        resolve(null);
                    };
                    img.onload = () => {
                        loadedCount++;
                        setProgress(Math.round((loadedCount / frameCount) * 100));
                        resolve(img);
                    };
                });
            };

            const promises = [];
            for (let i = 0; i < frameCount; i++) {
                promises.push(loadImage(i));
            }

            const results = await Promise.all(promises);
            setImages(results.filter(img => img !== null));
            setIsLoading(false);
        };

        loadImages();
    }, []);

    // Scroll & Animation Control
    useEffect(() => {
        if (isLoading || images.length === 0) return;

        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        let currentFrameIndex = 0;
        let targetFrameIndex = 0;
        let lastScrollY = window.scrollY;
        let scrollVelocity = 0;

        // Initialize high-end particles
        particlesRef.current = Array.from({ length: 60 }, () => new Particle(canvas.width, canvas.height));

        const resizeCanvas = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            render(currentFrameIndex);
        };

        const render = (index) => {
            if (!images[Math.round(index)]) return;
            const img = images[Math.round(index)];
            const canvasWidth = canvas.width;
            const canvasHeight = canvas.height;
            const imgWidth = img.width;
            const imgHeight = img.height;

            // Maintain "cover" or "contain" depending on cinematic intent
            // Scale slightly to account for rotation without showing edges
            const baseRatio = Math.max(canvasWidth / imgWidth, canvasHeight / imgHeight);
            const ratio = baseRatio * 1.05;
            const x = (canvasWidth - imgWidth * ratio) / 2;
            const y = (canvasHeight - imgHeight * ratio) / 2;

            context.clearRect(0, 0, canvasWidth, canvasHeight);

            context.save();
            // Centered Rotation for "Spin" effect
            context.translate(canvasWidth / 2, canvasHeight / 2);
            // Subtle spin based on scroll progress (approx -5 to 5 degrees)
            const spinAmount = (targetFrameIndex / frameCount - 0.5) * 0.15;
            context.rotate(spinAmount);
            context.translate(-canvasWidth / 2, -canvasHeight / 2);

            // Ultra-clarity filters
            context.filter = 'contrast(1.12) brightness(1.02) saturate(1.05) blur(0.25px)';
            context.imageSmoothingEnabled = true;
            context.imageSmoothingQuality = 'high';

            context.drawImage(img, 0, 0, imgWidth, imgHeight, x, y, imgWidth * ratio, imgHeight * ratio);
            context.restore();

            // Mask watermark (using vignette now for natural concealment)
            context.filter = 'none';
        };

        const animate = () => {
            const currentScrollY = window.scrollY;
            scrollVelocity = currentScrollY - lastScrollY;
            lastScrollY = currentScrollY;

            // LERP for Ultra-Smoothness
            // We glide towards the target frame index
            const lerpFactor = 0.1;
            currentFrameIndex += (targetFrameIndex - currentFrameIndex) * lerpFactor;

            render(currentFrameIndex);

            // Reactive Steam Update
            particlesRef.current.forEach(p => {
                if (!p.update(scrollVelocity)) {
                    p.reset(canvas.width, canvas.height);
                }
                p.draw(context);
            });

            requestAnimationFrame(animate);
        };

        window.addEventListener('resize', resizeCanvas);
        resizeCanvas();
        const animationId = requestAnimationFrame(animate);

        // GSAP Frame Progression
        const scrollST = ScrollTrigger.create({
            trigger: containerRef.current,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0,
            onUpdate: (self) => {
                // Update target, let LERP handle the visuals
                targetFrameIndex = Math.floor(self.progress * (frameCount - 1));
            }
        });

        // Narrative Section Animations
        gsap.utils.toArray('.narrative-section').forEach((section) => {
            gsap.fromTo(section,
                { opacity: 0, scale: 0.95, y: 40 },
                {
                    opacity: 1,
                    scale: 1,
                    y: 0,
                    scrollTrigger: {
                        trigger: section,
                        start: 'top 85%',
                        end: 'top 55%',
                        scrub: true,
                    }
                }
            );

            gsap.to(section, {
                opacity: 0,
                scale: 1.05,
                y: -40,
                scrollTrigger: {
                    trigger: section,
                    start: 'bottom 50%',
                    end: 'bottom 15%',
                    scrub: true,
                }
            });
        });

        return () => {
            window.removeEventListener('resize', resizeCanvas);
            scrollST.kill();
            cancelAnimationFrame(animationId);
            ScrollTrigger.getAll().forEach(st => st.kill());
        };
    }, [isLoading, images]);

    if (isLoading) {
        return (
            <div className="fixed inset-0 bg-[#050505] flex flex-col items-center justify-center z-[100] transition-opacity duration-1000">
                <div className="relative mb-12">
                    {/* Animated Brand Mark / Indicator */}
                    <div className="w-16 h-16 border-t-2 border-white/20 border-t-white rounded-full animate-spin mb-4 mx-auto" />
                    <div className="absolute inset-0 bg-white/5 blur-3xl rounded-full scale-150 animate-pulse" />
                </div>
                
                <div className="relative w-64 md:w-80 h-[2px] bg-white/5 rounded-full overflow-hidden mb-6">
                    <div 
                        className="h-full bg-gradient-to-r from-transparent via-white to-transparent shadow-[0_0_30px_rgba(255,255,255,0.8)] transition-all duration-700 ease-out" 
                        style={{ width: `${progress}%`, transition: 'width 0.8s cubic-bezier(0.65, 0, 0.35, 1)' }}
                    />
                </div>
                
                <div className="flex flex-col items-center gap-3">
                    <p className="text-white text-[10px] md:text-xs font-medium tracking-[0.6em] uppercase opacity-90 animate-pulse">
                        Awaken the Ritual
                    </p>
                    <p className="text-white/30 text-[9px] tracking-[0.3em] uppercase">
                        Mastering the Extraction • {progress}%
                    </p>
                </div>
            </div>
        );
    }
    return (
        <div ref={containerRef} className="relative w-full h-[800vh] md:h-[1000vh] bg-[#050505]">
            <div className="grain-overlay" />

            {/* Premium Header */}
            <nav className="fixed top-0 left-0 w-full z-[60] px-6 md:px-12 py-6 md:py-10 flex justify-between items-center pointer-events-auto">
                <div className="flex items-center gap-2 group cursor-pointer">
                    <div className="w-8 h-8 rounded-full border border-white/20 flex items-center justify-center group-hover:border-white/50 transition-colors">
                        <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                    </div>
                    <span className="text-white font-black tracking-[0.4em] uppercase text-[10px] md:text-xs">Scura</span>
                </div>
                
                <div className="hidden md:flex gap-10 items-center">
                    <a href="#origin" className="text-white/40 text-[9px] uppercase tracking-[0.4em] font-bold hover:text-white transition-all">Sourcing</a>
                    <a href="#alchemy" className="text-white/40 text-[9px] uppercase tracking-[0.4em] font-bold hover:text-white transition-all">Transformation</a>
                    <a href="#ritual" className="text-white/40 text-[9px] uppercase tracking-[0.4em] font-bold hover:text-white transition-all">Ritual</a>
                </div>
                
                <div className="flex items-center gap-6">
                    <button className="text-white/40 text-[9px] uppercase tracking-[0.4em] font-bold hover:text-white transition-colors">
                        Cart (0)
                    </button>
                    <div className="w-6 h-[1px] bg-white/20" />
                    <div className="flex flex-col gap-1 cursor-pointer group">
                        <div className="w-4 h-[1px] bg-white group-hover:w-6 transition-all" />
                        <div className="w-6 h-[1px] bg-white" />
                    </div>
                </div>
            </nav>

            <div className="sticky top-0 h-screen w-full flex items-center justify-center overflow-hidden">
                {/* Visual Canvas */}
                <canvas 
                    ref={canvasRef} 
                    className="w-full h-full object-cover"
                />

                {/* Cinematic Glass Overlay */}
                <div className="absolute inset-0 pointer-events-none z-10">
                    <div className="absolute inset-0 backdrop-blur-[25px] md:backdrop-blur-[45px] [mask-image:radial-gradient(circle_at_center,transparent_30%,black_100%)] opacity-40 md:opacity-60" />
                    
                    {/* Parallax Light Diffusion (Desktop Only) */}
                    <div 
                        className="hidden md:block absolute inset-0 transition-transform duration-1000 ease-out opacity-20"
                        style={{
                            background: `radial-gradient(circle at ${50 + progress * 0.15}% ${45 + progress * 0.1}%, rgba(255,255,255,0.9) 0%, transparent 45%)`,
                            transform: `translate(${(progress - 50) * 0.8}px, ${(progress - 50) * -0.4}px) scale(1.3)`,
                            mixBlendMode: 'screen'
                        }}
                    />

                    {/* Editorial Depth & Vignette (REPLACES BLACK BOX MASK) */}
                    <div className="absolute inset-0 bg-gradient-to-b from-[#050505]/60 via-transparent to-[#050505]/80" />
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,#050505_130%)] opacity-70 md:opacity-90" />
                </div>
            </div>

            {/* Narrative Storytelling Layer */}
            <div className="absolute top-0 left-0 w-full h-screen flex flex-col items-center justify-center p-6 md:p-8 z-30 pointer-events-none">
                <h1 className="text-6xl md:text-[14vw] font-[900] text-white/95 text-center leading-[0.9] md:leading-[0.8] tracking-tighter drop-shadow-2xl">
                    SCURA <br /> NOIR
                </h1>
                <p className="mt-8 md:mt-12 text-[10px] md:text-base text-white/40 font-bold tracking-[0.4em] md:tracking-[0.6em] uppercase text-center max-w-[280px] md:max-w-none">
                    Rare Origins • Masterfully Extracted
                </p>
                <div className="absolute bottom-16 md:bottom-24 flex flex-col items-center gap-4 md:gap-6 opacity-30">
                    <div className="w-[1px] h-12 md:h-16 bg-gradient-to-b from-white to-transparent" />
                    <p className="text-white text-[7px] md:text-[8px] tracking-[0.4em] uppercase font-medium">Begin the Extraction</p>
                </div>
            </div>

            {/* Section 01: Origin */}
            <div id="origin" className="absolute top-[200vh] md:top-[250vh] left-0 w-full h-screen flex items-center px-8 md:px-40 narrative-section z-30">
                <div className="max-w-4xl">
                    <p className="text-white/30 text-[9px] md:text-xs font-bold tracking-[0.4em] uppercase mb-4 md:mb-6 flex items-center gap-4">
                        <span className="w-8 h-[1px] bg-white/20" /> 01 — THE GENESIS
                    </p>
                    <h2 className="text-4xl md:text-9xl font-black text-white/95 mb-6 md:mb-10 leading-[0.95] md:leading-[0.9] tracking-tighter">
                        HARVESTED <br /> IN SHADOWS
                    </h2>
                    <p className="text-base md:text-4xl text-white/50 font-extralight italic leading-relaxed max-w-2xl border-l border-white/10 pl-6 md:pl-10">
                        "In the high-altitude mists of Ethiopia, we find the rare cherries that define our Noir blend."
                    </p>
                </div>
            </div>

            {/* Section 02: Transformation */}
            <div id="alchemy" className="absolute top-[450vh] md:top-[550vh] left-0 w-full h-screen flex items-center justify-end px-8 md:px-40 narrative-section z-30">
                <div className="max-w-4xl text-right">
                    <p className="text-white/30 text-[9px] md:text-xs font-bold tracking-[0.4em] uppercase mb-4 md:mb-6 flex items-center gap-4 justify-end">
                        02 — THE ALCHEMY <span className="w-8 h-[1px] bg-white/20" />
                    </p>
                    <h2 className="text-4xl md:text-9xl font-black text-white/95 mb-6 md:mb-10 leading-[0.95] md:leading-[0.9] tracking-tighter">
                        ALCHEMICAL <br /> PRECISION
                    </h2>
                    <p className="text-base md:text-4xl text-white/50 font-extralight italic leading-relaxed max-w-2xl ml-auto border-r border-white/10 pr-6 md:pr-10">
                        Roasting is not a process; it is a discipline. At 214°C, the chemical dance reaches its zenith.
                    </p>
                </div>
            </div>

            {/* Section 03: Final Result & CTA */}
            <div id="ritual" className="absolute top-[700vh] md:top-[850vh] left-0 w-full h-screen flex flex-col items-center justify-center p-6 md:p-8 narrative-section z-30">
                <div className="flex flex-col items-center text-center">
                    <p className="text-white/30 text-[9px] md:text-xs font-bold tracking-[0.4em] uppercase mb-8 md:mb-12">03 — THE TRANSCENDENCE</p>
                    <h2 className="text-5xl md:text-[14vw] font-black text-white/95 text-center mb-12 md:mb-20 tracking-tighter leading-[0.9] md:leading-[0.85]">
                        AWAKEN THE <br /> DARKNESS
                    </h2>
                    
                    <div className="flex flex-col md:flex-row gap-6 items-center">
                        <button className="group relative px-12 md:px-20 py-5 md:py-7 bg-white text-black font-black tracking-[0.3em] md:tracking-[0.4em] uppercase text-[10px] md:text-xs overflow-hidden hover:scale-105 active:scale-95 transition-all outline-none">
                            <span className="relative z-10">Purchase the Bloom</span>
                            <div className="absolute inset-0 bg-black translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                            <div className="absolute inset-0 bg-white z-0" />
                        </button>
                        <button className="px-10 py-5 text-white/40 font-bold tracking-[0.4em] uppercase text-[9px] md:text-xs hover:text-white transition-colors">
                            The Sourcing Story
                        </button>
                    </div>
                </div>

                {/* Cinematic Footer Section */}
                <footer className="absolute bottom-10 left-0 w-full px-8 md:px-20 flex flex-col md:flex-row justify-between items-center gap-8 md:gap-0">
                    <div className="flex gap-10">
                        {['Instagram', 'Terms', 'Privacy'].map((f) => (
                            <a key={f} href="#" className="text-[8px] md:text-[9px] text-white/20 hover:text-white/50 uppercase tracking-[0.3em] transition-colors">{f}</a>
                        ))}
                    </div>
                    <p className="text-[8px] md:text-[9px] text-white/20 uppercase tracking-[0.3em]">
                        © 2026 SCURA COFFEE ROASTERS • ATELIER NOIR
                    </p>
                    <div className="hidden md:block w-32 h-[1px] bg-white/10" />
                </footer>
            </div>
        </div>
    );
};

export default CoffeeScroll;
