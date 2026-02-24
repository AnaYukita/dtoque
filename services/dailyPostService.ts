import { supabase } from './supabaseClient';

export interface DailyPost {
    id: string;
    created_at: string;
    post_date: string;
    message_text: string;
    title?: string;
    posted: boolean;
    posted_at?: string;
    instagram_post_id?: string;
    user_id: string;
}

export const createDailyPost = async (postData: Omit<DailyPost, 'id' | 'created_at' | 'user_id' | 'posted' | 'posted_at' | 'instagram_post_id'>) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
        .from('daily_posts')
        .insert([{
            ...postData,
            user_id: user.id
        }])
        .select()
        .single();

    if (error) {
        console.error('Error creating daily post:', error);
        throw error;
    }
    return data;
};

export const getDailyPosts = async (limit = 30) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
        .from('daily_posts')
        .select('*')
        .eq('user_id', user.id)
        .order('post_date', { ascending: false })
        .limit(limit);

    if (error) {
        console.error('Error fetching daily posts:', error);
        return [];
    }
    return data as DailyPost[];
};

export const markPostAsPosted = async (postId: string, instagramPostId?: string) => {
    const { data, error } = await supabase
        .from('daily_posts')
        .update({
            posted: true,
            posted_at: new Date().toISOString(),
            instagram_post_id: instagramPostId
        })
        .eq('id', postId)
        .select()
        .single();

    if (error) {
        console.error('Error marking post as posted:', error);
        throw error;
    }
    return data;
};

export const deleteDailyPost = async (postId: string) => {
    const { error } = await supabase
        .from('daily_posts')
        .delete()
        .eq('id', postId);

    if (error) {
        console.error('Error deleting daily post:', error);
        throw error;
    }
    return true;
};
