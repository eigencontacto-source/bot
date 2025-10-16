import { supabase } from '../config/database';
import logger from '../utils/logger';

export interface ClientSession {
  date: string;
  notes: string;
  topics: string[];
  commitments?: string[];
  advisor?: string;
}

export interface DetailedClientData {
  businessInfo?: {
    startDate?: string;
    businessName?: string;
    legalName?: string;
    address?: string;
    website?: string;
    instagram?: string;
    facebook?: string;
    businessType?: string;
    monthlyRevenue?: string;
    experienceLevel?: string;
  };
  sessions?: ClientSession[];
  challenges?: string[];
  tools?: {
    shopify?: boolean;
    klaviyo?: boolean;
    metaAds?: boolean;
    googleAds?: boolean;
    hotjar?: boolean;
    pixelInstalled?: boolean;
  };
  preferredCategories?: string[];
  mainChallenges?: string[];
  registrationDate?: string;
}

/**
 * Get detailed client data from notes field
 */
export async function getDetailedClientData(clientId: string): Promise<DetailedClientData | null> {
  try {
    const { data: client, error } = await supabase
      .from('clients')
      .select('notes')
      .eq('id', clientId)
      .single();
    
    if (error || !client?.notes) {
      logger.debug(`No detailed data found for client ${clientId}`);
      return null;
    }
    
    // Handle both JSON string and object formats
    const detailedData = typeof client.notes === 'string' 
      ? JSON.parse(client.notes) as DetailedClientData
      : client.notes as DetailedClientData;
    return detailedData;
  } catch (error) {
    logger.error('Error parsing detailed client data:', error);
    return null;
  }
}

/**
 * Add a new session to client's history
 */
export async function addClientSession(
  clientId: string,
  session: ClientSession
): Promise<boolean> {
  try {
    const existingData = await getDetailedClientData(clientId) || {};
    
    // Initialize sessions array if it doesn't exist
    if (!existingData.sessions) {
      existingData.sessions = [];
    }
    
    // Add new session to the beginning (most recent first)
    existingData.sessions.unshift(session);
    
    // Update database
    const { error } = await supabase
      .from('clients')
      .update({ notes: JSON.stringify(existingData) })
      .eq('id', clientId);
    
    if (error) {
      logger.error('Error adding client session:', error);
      return false;
    }
    
    logger.info(`Session added for client ${clientId} on ${session.date}`);
    return true;
  } catch (error) {
    logger.error('Error in addClientSession:', error);
    return false;
  }
}

/**
 * Get all session history for a client
 */
export async function getClientSessionHistory(clientId: string): Promise<ClientSession[]> {
  const data = await getDetailedClientData(clientId);
  return data?.sessions || [];
}

/**
 * Get recent sessions (limited)
 */
export async function getRecentSessions(clientId: string, limit: number = 5): Promise<ClientSession[]> {
  const sessions = await getClientSessionHistory(clientId);
  return sessions.slice(0, limit);
}

/**
 * Search sessions by keyword
 */
export async function searchClientSessions(
  clientId: string,
  searchTerm: string
): Promise<ClientSession[]> {
  const sessions = await getClientSessionHistory(clientId);
  const term = searchTerm.toLowerCase();
  
  return sessions.filter(session => 
    session.notes.toLowerCase().includes(term) ||
    session.topics.some(topic => topic.toLowerCase().includes(term))
  );
}

/**
 * Get all open commitments from recent sessions
 */
export async function getOpenCommitments(clientId: string): Promise<string[]> {
  const sessions = await getClientSessionHistory(clientId);
  const allCommitments: string[] = [];
  
  // Get commitments from last 30 days
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  sessions.forEach(session => {
    const sessionDate = new Date(session.date);
    if (sessionDate > thirtyDaysAgo && session.commitments && session.commitments.length > 0) {
      allCommitments.push(...session.commitments);
    }
  });
  
  return allCommitments;
}

/**
 * Build enhanced context for chat AI
 */
export async function buildEnhancedChatContext(clientId: string): Promise<string> {
  try {
    const detailedData = await getDetailedClientData(clientId);
    
    if (!detailedData) {
      return '';
    }
    
    let context = '';
    
    // Business Information
    if (detailedData.businessInfo) {
      const info = detailedData.businessInfo;
      context += `\nINFORMACIÓN DEL NEGOCIO:\n`;
      if (info.businessName) context += `- Negocio: ${info.businessName}\n`;
      if (info.businessType) context += `- Tipo: ${info.businessType}\n`;
      if (info.website) context += `- Website: ${info.website}\n`;
      if (info.instagram) context += `- Instagram: @${info.instagram}\n`;
      if (info.monthlyRevenue) context += `- Ingresos: ${info.monthlyRevenue}\n`;
      if (info.experienceLevel) context += `- Experiencia: ${info.experienceLevel}\n`;
      if (info.startDate) {
        const startDate = new Date(info.startDate);
        const now = new Date();
        const daysSince = Math.floor((now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
        context += `- Cliente desde: ${info.startDate} (${daysSince} días)\n`;
      }
    }
    
    // Tools being used
    if (detailedData.tools) {
      context += `\nHERRAMIENTAS QUE USA:\n`;
      if (detailedData.tools.shopify) context += '- ✅ Shopify\n';
      if (detailedData.tools.klaviyo) context += '- ✅ Klaviyo\n';
      if (detailedData.tools.metaAds) context += '- ✅ Meta Ads\n';
      if (detailedData.tools.googleAds) context += '- ✅ Google Ads\n';
      if (detailedData.tools.hotjar) context += '- ✅ Hotjar\n';
      if (detailedData.tools.pixelInstalled === false) {
        context += '- ⚠️ Pixel META NO instalado (pendiente)\n';
      }
    }
    
    // Main Challenges
    const challenges = detailedData.challenges || detailedData.mainChallenges || [];
    if (challenges.length > 0) {
      context += `\nPRINCIPALES DESAFÍOS:\n`;
      challenges.forEach((challenge, i) => {
        context += `${i + 1}. ${challenge}\n`;
      });
    }
    
    // Recent Sessions (last 3)
    if (detailedData.sessions && detailedData.sessions.length > 0) {
      const recentSessions = detailedData.sessions.slice(0, 3);
      context += `\nÚLTIMAS ${recentSessions.length} SESIONES:\n`;
      
      recentSessions.forEach((session, i) => {
        context += `\nSesión ${i + 1} (${session.date}):\n`;
        if (session.topics && session.topics.length > 0) {
          context += `- Temas: ${session.topics.join(', ')}\n`;
        }
        if (session.notes && Array.isArray(session.notes)) {
          const notesText = session.notes.join('; ');
          context += `- Notas: ${notesText.substring(0, 200)}${notesText.length > 200 ? '...' : ''}\n`;
        } else if (session.notes && typeof session.notes === 'string') {
          context += `- Notas: ${session.notes.substring(0, 200)}${session.notes.length > 200 ? '...' : ''}\n`;
        }
        if (session.commitments && session.commitments.length > 0) {
          context += `- Pendiente: ${session.commitments.join('; ')}\n`;
        }
      });
      
      context += `\nTotal de sesiones registradas: ${detailedData.sessions.length}\n`;
    }
    
    // Open Commitments
    const openCommitments = await getOpenCommitments(clientId);
    if (openCommitments.length > 0) {
      context += `\n⚠️ COMPROMISOS PENDIENTES:\n`;
      openCommitments.forEach((commitment, i) => {
        context += `${i + 1}. ${commitment}\n`;
      });
    }
    
    return context;
  } catch (error) {
    logger.error('Error building enhanced chat context:', error);
    return '';
  }
}

/**
 * Analyze client progress
 */
export async function analyzeClientProgress(clientId: string) {
  try {
    const sessions = await getClientSessionHistory(clientId);
    const detailedData = await getDetailedClientData(clientId);
    
    const topicCounts: Record<string, number> = {};
    sessions.forEach(session => {
      session.topics.forEach(topic => {
        topicCounts[topic] = (topicCounts[topic] || 0) + 1;
      });
    });
    
    const topTopics = Object.entries(topicCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([topic, count]) => ({ topic, count }));
    
    let daysSinceStart = 0;
    if (detailedData?.businessInfo?.startDate) {
      const startDate = new Date(detailedData.businessInfo.startDate);
      const now = new Date();
      daysSinceStart = Math.floor((now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    }
    
    return {
      totalSessions: sessions.length,
      startDate: detailedData?.businessInfo?.startDate,
      daysSinceStart,
      mainChallenges: detailedData?.challenges || [],
      topTopics,
      recentActivity: sessions.slice(0, 3).map(s => s.date),
      openCommitments: await getOpenCommitments(clientId)
    };
  } catch (error) {
    logger.error('Error analyzing client progress:', error);
    return null;
  }
}
