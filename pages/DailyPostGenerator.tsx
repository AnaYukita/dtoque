import React, { useState, useRef, useEffect } from 'react';
import { generateDailyMessage, generatePostCaption } from '../services/geminiService';
import { createDailyPost, getDailyPosts, deleteDailyPost, DailyPost } from '../services/dailyPostService';
import { invokeAutopilot } from '../services/autopilotService';
import { supabase } from '../services/supabaseClient';
import { Loader2, Sparkles } from 'lucide-react';
import { generateSVG } from '../utils/carouselRenderer';

const DailyPostGenerator: React.FC = () => {
    const [loadingMode, setLoadingMode] = useState<'general' | 'personalized' | null>(null);
    const [postType, setPostType] = useState('default_carousel');
    const [generatorMode, setGeneratorMode] = useState<'feed' | 'story' | 'copywriter'>('feed');
    const [currentSlide, setCurrentSlide] = useState(0);
    const [currentIllustration, setCurrentIllustration] = useState('');
    const [slides, setSlides] = useState<any[]>([]);
    const [date, setDate] = useState('');
    const [caption, setCaption] = useState('');
    const [hashtags, setHashtags] = useState<string[]>([]);
    const [svgContent, setSvgContent] = useState('');
    const [savedPosts, setSavedPosts] = useState<DailyPost[]>([]);
    const [converting, setConverting] = useState(false);
    const [showScheduleModal, setShowScheduleModal] = useState(false);
    const [scheduleDate, setScheduleDate] = useState(new Date().toISOString().split('T')[0]);
    const [scheduleTime, setScheduleTime] = useState('09:00');
    const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
    const [isPosting, setIsPosting] = useState(false);
    const [onlyCaption, setOnlyCaption] = useState(false);
    const [manualFiles, setManualFiles] = useState<File[]>([]);
    const [manualPreviews, setManualPreviews] = useState<string[]>([]);
    const svgRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        fetchSavedPosts();
    }, []);

    const fetchSavedPosts = async () => {
        const posts = await getDailyPosts(10);
        setSavedPosts(posts);
    };



    const handleGenerate = async (mode: 'general' | 'personalized') => {
        if (loadingMode) return;
        setManualFiles([]);
        setManualPreviews([]);
        setLoadingMode(mode);
        try {
            if (onlyCaption) {
                // Generate ONLY Caption
                const result = await generatePostCaption(mode, postType);
                setCaption(result.caption);
                setHashtags(result.hashtags);
                setSvgContent('');
                setSlides([]);
                setDate(result.date);

                // Save to database
                const combinedData = {
                    slides: [],
                    caption: result.caption,
                    hashtags: result.hashtags
                };

                const createdPost = await createDailyPost({
                    post_date: new Date().toISOString().split('T')[0],
                    message_text: JSON.stringify(combinedData),
                    title: 'Legenda Diária'
                });

                if (createdPost) {
                    setSelectedPostId(createdPost.id);
                }
            } else {
                // Full generation (Carousel/Story)
                // Use the new service that matches client-side logic
                const result = await generateDailyMessage(mode, postType, isStory);

                // Check if result has slides (new format) -> it should per new service logic
                const newSlides = result.slides || [{ type: 'message', title: result.title, content: result.message }];

                // --- SELEÇÃO DE ILUSTRAÇÃO ALEATÓRIA ---
                const illustrationCount = 99;
                let randomIllustration;
                do {
                    randomIllustration = Math.floor(Math.random() * illustrationCount) + 1;
                } while ([64].includes(randomIllustration)); // 99 is now the max

                const ext = randomIllustration <= 5 ? 'png' : 'jpg';
                const illustrationPath = `/illustrations/${randomIllustration.toString().padStart(2, '0')}.${ext}`;
                setCurrentIllustration(illustrationPath);
                // ----------------------------------------

                setSlides(newSlides);
                setCaption(result.caption || '');
                setHashtags(result.hashtags || []);
                setCurrentSlide(0);
                setDate(result.date);

                // Update SVG - note external function signature might differ slightly, checking usage..
                // The new generateSVG expects: (dateStr, slide, index, total, format, sig)
                // We need to adapt the call in the useEffect mostly, but here we set state.

                // Save logic
                const combinedData = {
                    slides: newSlides,
                    caption: result.caption,
                    hashtags: result.hashtags
                };

                const createdPost = await createDailyPost({
                    post_date: new Date().toISOString().split('T')[0],
                    message_text: JSON.stringify(combinedData),
                    title: isStory ? 'Story Diário' : 'Carrossel Diário'
                });

                if (createdPost) {
                    setSelectedPostId(createdPost.id);
                }
            }

            await fetchSavedPosts();
        } catch (err: any) {
            console.error(err);
            alert(err.message || 'Erro ao gerar mensagem. Tente novamente.');
        } finally {
            setLoadingMode(null);
        }
    };



    const escapeXml = (unsafe: string | null | undefined) => {
        if (typeof unsafe !== 'string') return '';
        return unsafe.replace(/[<>&'"]/g, (c) => {
            switch (c) {
                case '<': return '&lt;';
                case '>': return '&gt;';
                case '&': return '&amp;';
                case '\'': return '&apos;';
                case '"': return '&quot;';
            }
            return c;
        });
    };



    const [isStory, setIsStory] = useState(false);

    // SVG generation logic moved to utils/carouselRenderer.ts


    // Update SVG when mode changes or slide changes
    useEffect(() => {
        if (manualPreviews.length > 0) {
            setSvgContent('');
            return;
        }
        if (slides.length > 0) {
            // New signature: dateStr, slide, index, total, format, signature, heroImage?
            // We don't use 'currentIllustration' anymore for the premium layout (unless we want to map it to heroImage?)
            // The Premium layout is text-heavy gradient. Let's pass it anyway if we want but maybe ignore it.
            const svg = generateSVG(
                date,
                slides[currentSlide],
                currentSlide,
                slides.length,
                isStory ? 'story' : 'feed',
                '@cheiadegracadiaria', // Assinatura atualizada
                currentIllustration
            );
            setSvgContent(svg);
        }
    }, [isStory, currentSlide, slides, date, currentIllustration, manualPreviews]);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;

        setManualFiles(files);
        setSlides(files.map((_, i) => ({ type: 'manual', title: `Arte ${i + 1}`, content: 'Upload Manual' })));

        const previews = files.map(file => URL.createObjectURL(file));
        setManualPreviews(previews);
        setCurrentSlide(0);
        setSvgContent(''); // Clear SVG content to show previews

        // Auto-set title for storage
        if (files.length > 1) {
            setPostType('manual_carousel');
        } else {
            setPostType('manual_single');
        }
    };

    const handleClearManual = () => {
        setManualFiles([]);
        setManualPreviews([]);
        setSlides([]);
        setSvgContent('');
        setCaption('');
        setHashtags([]);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleManualCaptionGenerate = async () => {
        if (manualFiles.length === 0) {
            alert('Selecione uma imagem primeiro.');
            return;
        }
        setLoadingMode('general'); // Use existing loader state
        try {
            const result = await generatePostCaption('general', manualFiles.length > 1 ? 'default_carousel' : 'story_msg_verse');
            setCaption(result.caption);
            setHashtags(result.hashtags);
        } catch (error) {
            console.error('Error generating caption for manual:', error);
            alert('Não foi possível gerar a legenda no momento.');
        } finally {
            setLoadingMode(null);
        }
    };

    const handleDownloadAll = async () => {
        if (slides.length === 0) return;

        setConverting(true);
        try {
            // Loop through all slides and download them
            for (let i = 0; i < slides.length; i++) {
                const svgc = generateSVG('', slides[i], i, slides.length, isStory ? 'story' : 'feed', '@cheiadegracadiaria', currentIllustration);

                const canvas = document.createElement('canvas');
                canvas.width = 1080;
                canvas.height = 1080;
                const ctx = canvas.getContext('2d');
                if (!ctx) continue;

                const img = new Image();
                const svgBlob = new Blob([svgc], { type: 'image/svg+xml;charset=utf-8' });
                const url = URL.createObjectURL(svgBlob);

                await new Promise((resolve) => {
                    img.onload = () => {
                        ctx.fillStyle = '#FFFFFF';
                        ctx.fillRect(0, 0, 1080, 1080);
                        ctx.drawImage(img, 0, 0);

                        canvas.toBlob((blob) => {
                            if (blob) {
                                const link = document.createElement('a');
                                link.download = `slide_${i + 1}_${date.replace(/\//g, '-')}.webp`;
                                link.href = URL.createObjectURL(blob);
                                link.click();
                                URL.revokeObjectURL(link.href);
                            }
                            resolve(true);
                        }, 'image/webp', 0.8);
                        URL.revokeObjectURL(url);
                    };
                    img.src = url;
                });

                // Small delay between downloads
                await new Promise(r => setTimeout(r, 200));
            }
        } catch (err) {
            console.error('Error downloading batch:', err);
            alert('Erro ao baixar carrossel.');
        } finally {
            setConverting(false);
        }
    };

    const handleNextSlide = () => {
        if (!slides.length) return;
        const next = (currentSlide + 1) % slides.length;
        setCurrentSlide(next);
        setSvgContent(generateSVG('', slides[next], next, slides.length, isStory ? 'story' : 'feed', '@cheiadegracadiaria', currentIllustration));
    };

    const handlePrevSlide = () => {
        if (!slides.length) return;
        const prev = (currentSlide - 1 + slides.length) % slides.length;
        setCurrentSlide(prev);
        setSvgContent(generateSVG('', slides[prev], prev, slides.length, isStory ? 'story' : 'feed', '@cheiadegracadiaria', currentIllustration));
    };

    const handlePost = async () => {
        if ((!selectedPostId && manualFiles.length === 0) || (manualFiles.length === 0 && slides.length === 0)) {
            alert('Nenhum post selecionado, gerado ou arquivo carregado.');
            return;
        }

        if (!window.confirm('Deseja preparar as imagens e postar no Instagram?')) return;

        setIsPosting(true);
        alert("Iniciando processamento das imagens (Compactando para WebP)...");
        try {
            // 1. Generate/Upload Images
            const uploadedUrls: string[] = [];
            const filesToDelete: string[] = [];

            if (manualFiles.length > 0) {
                console.log("[Post] Iniciando upload manual com compressão WebP...");
                // MANUAL UPLOAD MODE
                for (let i = 0; i < manualFiles.length; i++) {
                    const file = manualFiles[i];
                    // Mantemos o timestamp mas forçamos .webp
                    const fileName = `daily_posts/uploads/${Date.now()}_${i}.webp`;

                    // --- COMPRESSÃO WEB-P PARA UPLOAD MANUAL ---
                    const img = new Image();
                    const url = URL.createObjectURL(file);

                    const blob = await new Promise<Blob | null>((resolve, reject) => {
                        img.onload = () => {
                            const canvas = document.createElement('canvas');
                            // Reduzimos o tamanho se for muito gigante (Canva costuma exportar 3000px+)
                            const MAX_SIZE = 1440;
                            let width = img.width;
                            let height = img.height;

                            if (width > MAX_SIZE || height > MAX_SIZE) {
                                if (width > height) {
                                    height *= MAX_SIZE / width;
                                    width = MAX_SIZE;
                                } else {
                                    width *= MAX_SIZE / height;
                                    height = MAX_SIZE;
                                }
                            }

                            canvas.width = width;
                            canvas.height = height;
                            const ctx = canvas.getContext('2d');
                            if (!ctx) { resolve(null); return; }

                            ctx.drawImage(img, 0, 0, width, height);
                            canvas.toBlob(resolve, 'image/webp', 0.8);
                            URL.revokeObjectURL(url);
                        };
                        img.onerror = reject;
                        img.src = url;
                    });

                    if (!blob) throw new Error('Falha ao processar imagem manual ' + (i + 1));

                    const { error } = await supabase.storage
                        .from('marketing-posts')
                        .upload(fileName, blob, { contentType: 'image/webp', upsert: true });

                    if (error) throw error;

                    const { data: { publicUrl } } = supabase.storage
                        .from('marketing-posts')
                        .getPublicUrl(fileName);

                    uploadedUrls.push(publicUrl);
                    filesToDelete.push(fileName);
                }
                alert(`✅ ${manualFiles.length} imagens preparadas (WebP)! Iniciando postagem...`);
            } else {
                // AUTO GENERATION MODE
                // Pre-load illustration as Base64 to ensure it renders in Canvas
                // This is crucial because html-to-image/canvas often fail to load external resources
                let illustrationBase64 = currentIllustration;
                if (currentIllustration && !currentIllustration.startsWith('data:')) {
                    try {
                        const response = await fetch(currentIllustration);
                        const blob = await response.blob();
                        await new Promise((resolve) => {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                                illustrationBase64 = reader.result as string;
                                resolve(true);
                            };
                            reader.readAsDataURL(blob);
                        });
                    } catch (e) {
                        console.error("Erro ao converter imagem para base64:", e);
                    }
                }

                for (let i = 0; i < slides.length; i++) {
                    // Determine if date should be shown
                    const todayStr = new Date().toISOString().split('T')[0];
                    const hasPostToday = savedPosts.some(p => p.post_date === todayStr && p.id !== selectedPostId); // Exclude current if editing, but here we are posting. 
                    // Actually, if we are posting an ALREADY saved post, we should respect its "no date" status if it was generated that way?
                    // But the SVG is dynamic.
                    // Let's assume if it's the FIRST time we are posting today, show date.
                    // But savedPosts might contain THIS post if we just saved it.
                    // A better check: is this the chronologically first post of the day?
                    // Simplification for now: If there are OTHER posts today, hide date.
                    const otherPostsToday = savedPosts.filter(p => p.post_date === todayStr && p.id !== selectedPostId);
                    const showDate = otherPostsToday.length === 0;

                    // Use the base64 string instead of the path
                    const svgc = generateSVG('', slides[i], i, slides.length, isStory ? 'story' : 'feed', '@cheiadegracadiaria', illustrationBase64);

                    // Convert SVG to Blob (JPG)
                    const canvas = document.createElement('canvas');
                    canvas.width = 1080;
                    canvas.height = isStory ? 1920 : 1080;
                    const ctx = canvas.getContext('2d');
                    if (!ctx) throw new Error('Canvas context failure');

                    const img = new Image();
                    const svgBlob = new Blob([svgc], { type: 'image/svg+xml;charset=utf-8' });
                    const url = URL.createObjectURL(svgBlob);

                    const blob = await new Promise<Blob | null>((resolve, reject) => {
                        img.onload = () => {
                            ctx.fillStyle = '#FFFFFF';
                            ctx.fillRect(0, 0, 1080, 1080);
                            ctx.drawImage(img, 0, 0);
                            canvas.toBlob(resolve, 'image/webp', 0.8);
                            URL.revokeObjectURL(url);
                        };
                        img.onerror = reject;
                        img.src = url;
                    });

                    if (!blob) throw new Error('Falha ao gerar imagem blob');

                    // 2. Upload to Supabase Storage
                    const fileName = `daily_posts/frontend_gen/${selectedPostId}_${i}_${Date.now()}.webp`;
                    /* We need supabase client here. Assuming it is imported or available via service/hooks. 
                       If not in scope, we will use the service's client logic implicitly if we moved this to service, 
                       but strictly we need 'supabase' instance here. 
                       Let's assume 'supabase' is globally available or we need to import createClient.
                       Wait, this file doesn't seem to have 'supabase' imported. 
                       Checking imports... It has services. 
                       Use 'createDailyPost' service file to get the client? No.
                       I will import `supabase` from `../services/supabaseClient` at the top.
                    */

                    // FIX: Import supabase client at top of file needed.
                    // For now, I'll assume we can use the one from dailyPostService if exported, or just fetch via custom endpoint?
                    // Better: I will add the import in a separate edit, but for now I assume I can't restart.
                    // I will use a helper from services if available.
                    // Checking imports... `import { supabase } from '../services/supabaseClient';`

                    const { error } = await supabase.storage.from('marketing-posts').upload(fileName, blob, { contentType: 'image/webp', upsert: true });

                    if (error) throw error;

                    const { data: { publicUrl } } = supabase.storage.from('marketing-posts').getPublicUrl(fileName);
                    uploadedUrls.push(publicUrl);
                }

                // 3. Call Edge Function with Hybrid Mode
                const fullCaption = `${caption}\n\n${hashtags.join(' ')}`;

                // If it's a new manual post, we might need a temporary ID or use a dedicated flow
                let postIdToUse = selectedPostId;
                if (!postIdToUse && manualFiles.length > 0) {
                    // Create a record first so we have a reference
                    const combinedData = {
                        slides: slides,
                        caption: caption,
                        hashtags: hashtags,
                        isManual: true,
                        remoteUrls: uploadedUrls
                    };
                    const created = await createDailyPost({
                        post_date: new Date().toISOString().split('T')[0],
                        message_text: JSON.stringify(combinedData),
                        title: manualFiles.length > 1 ? 'Manual: Carrossel' : 'Manual: Arte Única'
                    });
                    if (created) postIdToUse = created.id;
                }

                const response = await invokeAutopilot(postIdToUse!, {
                    type: 'publish_only',
                    imageUrls: uploadedUrls,
                    caption: fullCaption,
                    target: isStory ? 'story' : 'feed'
                });

                if (response.success || (response as any).status === 200) {
                    alert(`✅ Postado com Sucesso! (Modo Direto). Status: ${response.message || 'OK'}`);

                    // 4. CLEANUP: Delete temporary images from Supabase Storage
                    if (filesToDelete.length > 0) {
                        await supabase.storage.from('marketing-posts').remove(filesToDelete);
                        console.log("Cleanup: Arquivos temporários removidos do Supabase.");
                    }

                    await fetchSavedPosts();
                    setManualFiles([]);
                    setManualPreviews([]);
                } else {
                    throw new Error(response.error || 'Erro no envio.');
                }

                setManualPreviews([]);
            }
        } catch (error: any) {
            console.error('Erro ao postar:', error);
            alert('❌ Erro: ' + (error.message || error));
        } finally {
            setIsPosting(false);
        }
    };

    const handleSelectPost = (post: DailyPost) => {
        try {
            let loadedSlides = [];
            let loadedCaption = '';
            let loadedHashtags: string[] = [];

            try {
                // Try parsing as JSON
                const parsed = JSON.parse(post.message_text);

                if (Array.isArray(parsed)) {
                    // Legacy Carousel Format (Array of slides only)
                    loadedSlides = parsed;
                } else if (parsed.slides) {
                    // New Full Format
                    loadedSlides = parsed.slides;
                    loadedCaption = parsed.caption || '';
                    loadedHashtags = parsed.hashtags || [];

                    // Handle pre-uploaded/manual images
                    if (parsed.remoteUrls && Array.isArray(parsed.remoteUrls)) {
                        setManualPreviews(parsed.remoteUrls);
                    } else {
                        setManualPreviews([]);
                    }
                } else {
                    // Singular object fallback
                    loadedSlides = [{ type: 'message', title: post.title || 'Para hoje:', content: post.message_text }];
                }
            } catch (e) {
                // Legacy Plain Text Format
                loadedSlides = [{
                    type: 'message',
                    title: post.title || 'Para hoje:',
                    content: post.message_text
                }];
            }

            // Safe date parsing
            let dateDisplay = '';
            try {
                if (post.post_date) {
                    const dateObj = new Date(post.post_date.includes('T') ? post.post_date : post.post_date + 'T12:00:00');
                    if (!isNaN(dateObj.getTime())) {
                        dateDisplay = dateObj.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
                    } else { throw new Error('Invalid date'); }
                } else {
                    dateDisplay = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
                }
            } catch (e) {
                dateDisplay = 'Hoje';
            }

            setSlides(loadedSlides);
            setCaption(loadedCaption);
            setHashtags(loadedHashtags);
            setCurrentSlide(0);
            setDate(dateDisplay);

            // Select a random illustration for loaded post
            const illustrationCount = 111;
            let randomIllustration;
            do {
                randomIllustration = Math.floor(Math.random() * illustrationCount) + 1;
            } while ([64, 99].includes(randomIllustration));

            const ext = randomIllustration <= 5 ? 'png' : 'jpg';
            const illustrationPath = `/illustrations/${randomIllustration.toString().padStart(2, '0')}.${ext}`;
            setCurrentIllustration(illustrationPath);

            setSvgContent(generateSVG('', loadedSlides[0], 0, loadedSlides.length, isStory ? 'story' : 'feed', '@cheiadegracadiaria', illustrationPath));

            setSelectedPostId(post.id);

        } catch (error) {
            console.error('Error selecting post:', error);
            alert('Não foi possível carregar este item.');
        }
    };

    const handleConvertSingle = async () => {
        if (!svgContent) return;
        setConverting(true);
        try {
            const canvas = document.createElement('canvas');
            canvas.width = 1080;
            canvas.height = 1080;
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('Canvas context not available');

            const img = new Image();
            const svgBlob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
            const url = URL.createObjectURL(svgBlob);

            img.onload = () => {
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(0, 0, 1080, 1080);
                ctx.drawImage(img, 0, 0);

                canvas.toBlob((blob) => {
                    if (blob) {
                        const link = document.createElement('a');
                        link.download = `post_${date.replace(/\//g, '-')}.jpg`;
                        link.href = URL.createObjectURL(blob);
                        link.click();
                        URL.revokeObjectURL(link.href);
                    }
                    setConverting(false);
                }, 'image/webp', 0.8);
                URL.revokeObjectURL(url);
            };
            img.src = url;
        } catch (err) {
            console.error(err);
            setConverting(false);
        }
    }

    const handleDeletePost = async (e: React.MouseEvent, id: string) => {
        e.stopPropagation(); // Prevent selecting the post
        if (window.confirm('Tem certeza que deseja apagar este post do histórico?')) {
            try {
                await deleteDailyPost(id);
                setSavedPosts(prev => prev.filter(post => post.id !== id));
            } catch (err) {
                alert('Erro ao apagar post.');
            }
        }
    };

    const handleScheduleConfirm = async () => {
        if ((!selectedPostId && manualFiles.length === 0) || (manualFiles.length === 0 && slides.length === 0)) return;

        setConverting(true);
        try {
            let uploadedUrls: string[] = [];

            if (manualFiles.length > 0) {
                // 1. MANUAL UPLOAD MODE (Already working)
                for (let i = 0; i < manualFiles.length; i++) {
                    const file = manualFiles[i];
                    const fileName = `daily_posts/scheduled/${Date.now()}_${i}_${file.name}`;
                    const { error } = await supabase.storage.from('marketing-posts').upload(fileName, file, { contentType: file.type, upsert: true });
                    if (error) throw error;
                    const { data: { publicUrl } } = supabase.storage.from('marketing-posts').getPublicUrl(fileName);
                    uploadedUrls.push(publicUrl);
                }
            } else if (slides.length > 0) {
                // 2. AUTO GENERATION MODE (The Fix)
                console.log("[Schedule] Gerando imagens para agendamento...");

                // Pre-load illustration
                let illustrationBase64 = currentIllustration;
                if (currentIllustration && !currentIllustration.startsWith('data:')) {
                    try {
                        const response = await fetch(currentIllustration);
                        const blob = await response.blob();
                        await new Promise((resolve) => {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                                illustrationBase64 = reader.result as string;
                                resolve(true);
                            };
                            reader.readAsDataURL(blob);
                        });
                    } catch (e) {
                        console.error("Erro ao converter imagem para base64:", e);
                    }
                }

                for (let i = 0; i < slides.length; i++) {
                    const svgc = generateSVG('', slides[i], i, slides.length, isStory ? 'story' : 'feed', '@cheiadegracadiaria', illustrationBase64);

                    const canvas = document.createElement('canvas');
                    canvas.width = 1080;
                    canvas.height = isStory ? 1920 : 1080;
                    const ctx = canvas.getContext('2d');
                    if (!ctx) throw new Error('Canvas context failure');

                    const img = new Image();
                    const svgBlob = new Blob([svgc], { type: 'image/svg+xml;charset=utf-8' });
                    const url = URL.createObjectURL(svgBlob);

                    const blob = await new Promise<Blob | null>((resolve, reject) => {
                        img.onload = () => {
                            ctx.fillStyle = '#FFFFFF';
                            ctx.fillRect(0, 0, 1080, 1080);
                            ctx.drawImage(img, 0, 0);
                            canvas.toBlob(resolve, 'image/webp', 0.8);
                            URL.revokeObjectURL(url);
                        };
                        img.onerror = reject;
                        img.src = url;
                    });

                    if (!blob) throw new Error('Falha ao gerar imagem blob');

                    const fileName = `daily_posts/scheduled/auto_${Date.now()}_${i}.webp`;
                    const { error } = await supabase.storage.from('marketing-posts').upload(fileName, blob, { contentType: 'image/webp', upsert: true });
                    if (error) throw error;

                    const { data: { publicUrl } } = supabase.storage.from('marketing-posts').getPublicUrl(fileName);
                    uploadedUrls.push(publicUrl);
                }
            }

            const combinedData = {
                slides,
                caption,
                hashtags,
                remoteUrls: uploadedUrls
            };

            const scheduledDateObj = new Date(`${scheduleDate}T${scheduleTime}:00`);
            const scheduledIso = scheduledDateObj.toISOString();

            await createDailyPost({
                post_date: scheduledIso,
                message_text: JSON.stringify(combinedData),
                title: manualFiles.length > 0 ? 'Upload Manual (Agendado)' : (isStory ? 'Story Diário (Agendado)' : 'Carrossel Diário (Agendado)')
            });

            await fetchSavedPosts();
            setShowScheduleModal(false);
            setManualFiles([]);
            setManualPreviews([]);
            alert(`Post agendado com sucesso para ${scheduleDate} às ${scheduleTime}!`);
        } catch (err: any) {
            console.error(err);
            alert('Erro ao agendar postagem: ' + err.message);
        } finally {
            setConverting(false);
        }
    };

    const handleExportCSV = () => {
        if (slides.length === 0) {
            alert('Gere ou selecione um post primeiro.');
            return;
        }

        // CSV Header
        let csvContent = "data:text/csv;charset=utf-8,Titulo,Mensagem,Data\n";

        // CSV Rows
        slides.forEach(slide => {
            const title = (slide.title || '').replace(/"/g, '""'); // Escape quotes
            const content = (slide.content || '').replace(/"/g, '""');
            const row = `"${title}","${content}","${date}"`;
            csvContent += row + "\n";
        });

        // Download
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `canva_bulk_${date.replace(/\//g, '-')}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="flex-1 bg-bg-light dark:bg-bg-dark p-8 md:p-12 overflow-y-auto">
            <div className="max-w-[1600px] mx-auto">
                <header className="mb-12">
                    <div className="flex items-center gap-3 mb-2">
                        <h1 className="text-3xl font-black text-brand-dark dark:text-white flex items-center gap-3">
                            <Sparkles className="size-8 text-primary" />
                            Gerador de Post Diário <span className="text-xs bg-purple-600 text-white px-2 py-1 rounded shadow-sm animate-pulse">v3.5 (Layout Divino)</span>
                        </h1>
                        <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-full text-xs font-medium border border-indigo-200">
                                v3.2 (Proxy)
                            </span>
                            <span className="flex items-center gap-1.5 px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full text-xs font-medium border border-emerald-200">
                                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                                Proxy IA Ativo
                            </span>
                            <span className="px-2 py-0.5 bg-orange-100 text-orange-700 rounded-full text-[10px] font-bold border border-orange-200 animate-bounce">
                                ATUALIZADO: {new Date().toLocaleTimeString()}
                            </span>
                        </div>
                    </div>
                    <p className="text-gray-500">Gere carrosséis completos com mensagens divinas</p>
                </header>

                <div className="grid lg:grid-cols-2 gap-8">
                    {/* Generator Section */}
                    <div className="space-y-6">
                        <div className="bg-white dark:bg-[#152a20] p-8 rounded-3xl border border-[#e5e7eb] dark:border-[#2d3a33] shadow-sm">
                            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                                <span className="material-symbols-outlined text-primary">auto_awesome</span>
                                Gerar Carrossel
                            </h2>

                            {/* New Tab Interface */}
                            <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl mb-6">
                                <button
                                    onClick={() => {
                                        setIsStory(false);
                                        // Update preview if exists
                                        if (slides.length > 0) {
                                            // Force update SVG with new mode (false = feed)
                                            // We need to pass the mode explicitly because state update might be async or closed over? 
                                            // Actually best to rely on useEffect or helper, but here explicit is safe.
                                            // Note: generateSVG uses 'isStory' state. We need to handle that carefully.
                                            // Better: Set state, and have a useEffect watch isStory? 
                                            // Or allow generateSVG to take an override.
                                            // Let's refactor generateSVG to take isStoryOverride. 
                                            // See below.
                                        }
                                    }}
                                    className={`flex-1 py-2 px-4 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2 ${!isStory ? 'bg-white dark:bg-[#152a20] text-brand-dark dark:text-white shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                                >
                                    <span className="material-symbols-outlined text-lg">grid_view</span>
                                    Feed (1:1)
                                </button>
                                <button
                                    onClick={() => {
                                        setIsStory(true);
                                    }}
                                    className={`flex-1 py-2 px-4 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2 ${isStory ? 'bg-white dark:bg-[#152a20] text-brand-dark dark:text-white shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                                >
                                    <span className="material-symbols-outlined text-lg">smartphone</span>
                                    Story (9:16)
                                </button>
                            </div>

                            {/* Manual Upload - High Visibility */}
                            <div className="mb-6 p-4 bg-orange-50 dark:bg-orange-900/10 border-2 border-dashed border-orange-200 dark:border-orange-800 rounded-2xl">
                                <div className="flex flex-col gap-3">
                                    <div className="flex items-center justify-between">
                                        <h4 className="text-xs font-black uppercase tracking-widest text-orange-600 dark:text-orange-400 flex items-center gap-2">
                                            <span className="material-symbols-outlined text-sm">upload_file</span>
                                            Upload Manual (Canva)
                                        </h4>
                                        {manualFiles.length > 0 && (
                                            <button
                                                onClick={handleClearManual}
                                                className="text-[10px] font-bold text-red-500 hover:text-red-700 underline flex items-center gap-1"
                                            >
                                                <span className="material-symbols-outlined text-xs">close</span>
                                                Limpar Seleção
                                            </button>
                                        )}
                                    </div>
                                    <button
                                        onClick={() => fileInputRef.current?.click()}
                                        className={`w-full py-4 rounded-xl transition-all flex flex-col items-center justify-center gap-1 group ${manualFiles.length > 0 ? 'bg-orange-500 text-white border-none' : 'bg-white dark:bg-gray-800 border-2 border-dashed border-gray-300 dark:border-gray-600 text-gray-400 hover:border-orange-400 hover:text-orange-500'}`}
                                    >
                                        <span className={`material-symbols-outlined text-3xl transition-transform ${manualFiles.length === 0 ? 'group-hover:scale-110' : ''}`}>
                                            {manualFiles.length > 0 ? 'check_circle' : 'add_photo_alternate'}
                                        </span>
                                        <span className="text-sm font-black">
                                            {manualFiles.length > 0 ? `${manualFiles.length} Artes Selecionadas` : 'Selecionar Artes do Canva'}
                                        </span>
                                    </button>

                                    {manualFiles.length > 0 && (
                                        <div className="space-y-3 mt-2 border-t border-orange-100 dark:border-orange-800 pt-4">
                                            <div className="flex flex-col gap-1.5">
                                                <label className="text-[10px] font-bold uppercase text-gray-500 ml-1">Legenda da Postagem</label>
                                                <textarea
                                                    value={caption}
                                                    onChange={(e) => setCaption(e.target.value)}
                                                    placeholder="Escreva sua legenda aqui..."
                                                    className="w-full h-32 p-3 rounded-xl border border-gray-200 dark:border-gray-700 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-orange-400 outline-none transition-all resize-none"
                                                />
                                            </div>

                                            <div className="flex flex-col gap-1.5">
                                                <label className="text-[10px] font-bold uppercase text-gray-500 ml-1">Hashtags (separadas por espaço)</label>
                                                <input
                                                    type="text"
                                                    value={hashtags.join(' ')}
                                                    onChange={(e) => setHashtags(e.target.value.split(' ').filter(t => t.startsWith('#') || t.length > 0).map(t => t.startsWith('#') ? t : `#${t}`))}
                                                    placeholder="#gratidao #fe..."
                                                    className="w-full h-10 px-3 rounded-xl border border-gray-200 dark:border-gray-700 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-orange-400 outline-none transition-all"
                                                />
                                            </div>

                                            <div className="relative flex items-center gap-2 py-2">
                                                <div className="flex-1 h-px bg-gray-100 dark:bg-gray-800"></div>
                                                <span className="text-[9px] font-bold text-gray-400 uppercase">Ou use IA</span>
                                                <div className="flex-1 h-px bg-gray-100 dark:bg-gray-800"></div>
                                            </div>

                                            <button
                                                onClick={handleManualCaptionGenerate}
                                                disabled={loadingMode !== null}
                                                className="w-full py-2 bg-white dark:bg-gray-800 border border-orange-100 dark:border-orange-900 rounded-xl text-orange-400 dark:text-orange-500 font-bold text-[10px] flex items-center justify-center gap-2 hover:bg-orange-50 transition-all"
                                            >
                                                <span className="material-symbols-outlined text-sm">
                                                    {loadingMode ? 'sync' : 'auto_awesome'}
                                                </span>
                                                {loadingMode ? 'Gerando...' : 'Gerar com IA'}
                                            </button>
                                        </div>
                                    )}

                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        onChange={handleFileSelect}
                                        multiple
                                        accept="image/*"
                                        className="hidden"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col gap-3">
                                <div className="relative">
                                    <select
                                        value={postType}
                                        onChange={(e) => setPostType(e.target.value)}
                                        className="w-full appearance-none bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 py-3 px-4 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 font-medium"
                                    >
                                        <option value="default_carousel">Carrossel Diário (5 Slides)</option>
                                        <option value="story_msg_verse">Mensagem + Versículo (1 Slide)</option>
                                        <option value="story_prayer">Apenas Oração (1 Slide)</option>
                                        <option value="story_name_msg_verse">Nome + Mensagem + Versículo</option>
                                        <option value="story_name_prayer">Nome + Oração</option>
                                        <option value="story_name_verse">Nome + Versículo</option>
                                    </select>
                                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">
                                        <span className="material-symbols-outlined">expand_more</span>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-all" onClick={() => setOnlyCaption(!onlyCaption)}>
                                    <div className={`w-6 h-6 rounded flex items-center justify-center transition-all ${onlyCaption ? 'bg-primary text-brand-dark' : 'border-2 border-gray-300 dark:border-gray-600'}`}>
                                        {onlyCaption && <span className="material-symbols-outlined text-sm font-bold">check</span>}
                                    </div>
                                    <span className="text-sm font-bold text-gray-700 dark:text-gray-300">Gerar apenas legenda (sem imagem)</span>
                                </div>

                                <div className="flex flex-col gap-3">
                                    {isStory ? (
                                        <button
                                            onClick={() => handleGenerate('general')}
                                            disabled={loadingMode !== null}
                                            className="w-full bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white font-black py-4 rounded-xl shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                                        >
                                            <span className="material-symbols-outlined">
                                                {loadingMode ? 'sync' : 'auto_awesome'}
                                            </span>
                                            {loadingMode ? 'Gerando Story...' : 'Gerar Story (9:16)'}
                                        </button>
                                    ) : (
                                        <div className="flex flex-col gap-3">
                                            <button
                                                onClick={() => handleGenerate('general')}
                                                disabled={loadingMode !== null}
                                                className="w-full bg-primary/10 border border-primary/20 text-primary hover:bg-primary hover:text-brand-dark font-black py-4 rounded-xl shadow-sm transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                                            >
                                                <span className="material-symbols-outlined">
                                                    {loadingMode === 'general' ? 'sync' : 'auto_awesome'}
                                                </span>
                                                {loadingMode === 'general' ? 'Gerando...' : 'Gerar Post Feed (1:1)'}
                                            </button>

                                            <button
                                                onClick={() => handleGenerate('personalized')}
                                                disabled={loadingMode !== null}
                                                className="w-full bg-accent-lilac/20 border border-accent-lilac/30 text-[#5a4ea3] hover:bg-accent-lilac hover:text-white font-black py-4 rounded-xl shadow-sm transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                                            >
                                                <span className="material-symbols-outlined">
                                                    {loadingMode === 'personalized' ? 'sync' : 'person'}
                                                </span>
                                                {loadingMode === 'personalized' ? 'Gerando...' : 'Gerar com Nome Aleatório'}
                                            </button>
                                        </div>
                                    )}

                                </div>
                            </div>

                            {(svgContent || manualFiles.length > 0) && (
                                <div className="mt-6 space-y-3">

                                    <button
                                        onClick={handlePost}
                                        disabled={isPosting || (!selectedPostId && manualFiles.length === 0)}
                                        className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 disabled:opacity-50 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2"
                                    >
                                        <span className="material-symbols-outlined">{isPosting ? 'sync' : 'send'}</span>
                                        {isPosting ? 'Postando...' : 'Postar no Instagram'}
                                    </button>


                                    <button
                                        onClick={() => setShowScheduleModal(true)}
                                        className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2"
                                    >
                                        <span className="material-symbols-outlined">schedule</span>
                                        Agendar Postagem
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Saved Posts History */}
                        <div className="bg-white dark:bg-[#152a20] p-8 rounded-3xl border border-[#e5e7eb] dark:border-[#2d3a33] shadow-sm">
                            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                                <span className="material-symbols-outlined text-primary">history</span>
                                Histórico (Clique para carregar)
                            </h3>
                            <div className="space-y-2 max-h-96 overflow-y-auto">
                                {savedPosts.map(post => {
                                    // Try to peek content for preview
                                    let previewText = post.message_text;
                                    try {
                                        const parsed = JSON.parse(post.message_text);
                                        if (Array.isArray(parsed) && parsed[0]) {
                                            previewText = parsed[1]?.content || parsed[0].content; // Try to show message, not intro
                                        }
                                    } catch (e) { }

                                    return (
                                        <div key={post.id} className="relative group">
                                            <button
                                                onClick={() => handleSelectPost(post)}
                                                className="w-full text-left p-3 bg-gray-50 dark:bg-gray-800 rounded-lg hover:bg-green-50 dark:hover:bg-green-900/20 border border-transparent hover:border-green-200 transition-all pr-10"
                                            >
                                                <div className="flex items-center justify-between mb-1">
                                                    <span className="text-xs font-bold text-gray-400 group-hover:text-primary transition-colors">
                                                        {new Date(post.post_date).toLocaleDateString('pt-BR')}
                                                    </span>
                                                    {post.posted && (
                                                        <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                                                            Postado
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-sm text-gray-700 dark:text-gray-300 line-clamp-2 font-medium">
                                                    {previewText}
                                                </p>
                                            </button>
                                            <button
                                                onClick={(e) => handleDeletePost(e, post.id)}
                                                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full text-gray-400 hover:bg-red-50 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all z-10"
                                                title="Apagar do histórico"
                                            >
                                                <span className="material-symbols-outlined text-lg">delete</span>
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* Preview Section */}
                    <div className="space-y-6">
                        <div className="bg-white dark:bg-[#152a20] p-8 rounded-3xl border border-[#e5e7eb] dark:border-[#2d3a33] shadow-sm">
                            <div className="flex justify-between items-center mb-6">
                                <h2 className="text-xl font-bold flex items-center gap-2">
                                    <span className="material-symbols-outlined text-primary">preview</span>
                                    Prévia do Slide
                                </h2>
                                {slides.length > 0 && (
                                    <span className="text-sm font-bold text-gray-400">
                                        Slide {currentSlide + 1} de {slides.length}
                                    </span>
                                )}
                            </div>

                            <div className="relative group">
                                <div
                                    ref={svgRef}
                                    className={`${isStory ? 'aspect-[9/16]' : 'aspect-square'} bg-gray-100 dark:bg-gray-800 rounded-2xl overflow-hidden shadow-lg mx-auto flex items-center justify-center`}
                                    style={{ height: isStory ? '80vh' : 'auto', maxHeight: '100%' }}
                                >
                                    {manualPreviews.length > 0 ? (
                                        <img
                                            src={manualPreviews[currentSlide]}
                                            className="w-full h-full object-contain"
                                            alt="Preview"
                                        />
                                    ) : svgContent ? (
                                        <div
                                            className="w-full h-full"
                                            dangerouslySetInnerHTML={{ __html: svgContent }}
                                        />
                                    ) : (
                                        <div className="flex items-center justify-center h-full text-gray-400">Gere um carrossel para ver</div>
                                    )}
                                </div>

                                {slides.length > 1 && (
                                    <>
                                        <button
                                            onClick={handlePrevSlide}
                                            className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white text-gray-800 p-2 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
                                        >
                                            <span className="material-symbols-outlined">chevron_left</span>
                                        </button>
                                        <button
                                            onClick={handleNextSlide}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white text-gray-800 p-2 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
                                        >
                                            <span className="material-symbols-outlined">chevron_right</span>
                                        </button>
                                    </>
                                )}
                            </div>

                            {slides.length > 0 && (
                                <div className="flex justify-center gap-2 mt-4">
                                    {slides.map((_, idx) => (
                                        <div
                                            key={idx}
                                            className={`h-2 rounded-full transition-all ${idx === currentSlide ? 'w-6 bg-primary' : 'w-2 bg-gray-300'}`}
                                        />
                                    ))}
                                </div>
                            )}

                            {/* Caption & Hashtags Area */}
                            {(caption || hashtags.length > 0) && (
                                <div className="mt-8 pt-6 border-t border-gray-100 dark:border-gray-700">
                                    <h3 className="font-bold text-sm text-gray-500 mb-2 uppercase">Legenda para Copiar</h3>
                                    <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-xl text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap font-medium">
                                        {caption}
                                        <div className="mt-4 flex flex-wrap gap-2">
                                            {hashtags.map((tag, i) => (
                                                <span key={i} className="text-primary font-bold">{tag}</span>
                                            ))}
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => {
                                            const textToCopy = `${caption}\n\n${hashtags.join(' ')}`;
                                            navigator.clipboard.writeText(textToCopy);
                                            alert('Legenda copiada!');
                                        }}
                                        className="mt-2 text-xs font-bold text-primary hover:text-brand-dark flex items-center gap-1"
                                    >
                                        <span className="material-symbols-outlined text-sm">content_copy</span>
                                        Copiar Legenda
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Scheduling Modal */}
            {
                showScheduleModal && (
                    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-6">
                        <div className="bg-white dark:bg-[#152a20] w-full max-w-md rounded-3xl p-8 shadow-2xl animate-in fade-in zoom-in duration-300">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="size-10 bg-blue-500/10 text-blue-500 rounded-xl flex items-center justify-center">
                                    <span className="material-symbols-outlined font-bold">schedule</span>
                                </div>
                                <h2 className="text-2xl font-black text-brand-dark dark:text-white">Agendar Post</h2>
                            </div>

                            <div className="space-y-4">
                                <div className="flex flex-col gap-2">
                                    <label className="text-xs font-bold uppercase tracking-wider text-gray-400 ml-1">Data da Postagem</label>
                                    <input
                                        type="date"
                                        value={scheduleDate}
                                        onChange={(e) => setScheduleDate(e.target.value)}
                                        className="w-full h-12 px-4 rounded-xl border border-[#e5e7eb] dark:border-[#2d3a33] dark:bg-[#1a2e24] focus:ring-2 focus:ring-primary outline-none transition-all"
                                    />
                                </div>
                                <div className="flex flex-col gap-2">
                                    <label className="text-xs font-bold uppercase tracking-wider text-gray-400 ml-1">Horário (Opcional)</label>
                                    <input
                                        type="time"
                                        value={scheduleTime}
                                        onChange={(e) => setScheduleTime(e.target.value)}
                                        className="w-full h-12 px-4 rounded-xl border border-[#e5e7eb] dark:border-[#2d3a33] dark:bg-[#1a2e24] focus:ring-2 focus:ring-primary outline-none transition-all"
                                    />
                                </div>

                                <div className="flex gap-3 mt-8">
                                    <button
                                        onClick={() => setShowScheduleModal(false)}
                                        className="flex-1 h-12 font-bold text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        onClick={handleScheduleConfirm}
                                        className="flex-[2] h-12 font-black bg-primary text-brand-dark rounded-xl shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all"
                                    >
                                        Agendar Agora
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )
            }
        </div>
    );
};

export default DailyPostGenerator;
