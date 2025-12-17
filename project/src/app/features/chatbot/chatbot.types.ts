export interface NavigationTarget {
    id: string;
    label: string;
    route: string;
    keywords: string[];
    description?: string;
}

export interface ChatbotResponse {
    intent: 'navigate' | 'answer' | 'clarify' | 'unknown';
    navigation: {
        targetId: string | null;
        confidence: number;
    };
    message: {
        type: 'plain' | 'rich';
        text: string;
        suggestions?: string[];
    };
}

export interface ChatMessage {
    sender: 'user' | 'bot';
    text: string;
    timestamp: Date;
    suggestions?: string[];
}
