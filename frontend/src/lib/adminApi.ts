import axios from 'axios'

const API_BASE = 'http://localhost:3000/api'

export interface AdminStats {
  clients: {
    total: number
    active: number
  }
  categories: number
  documents: number
  embeddings: number
  sessions: number
  messages: number
  recentSessionsCount: number
}

export interface Client {
  id: string
  name: string
  email: string
  phone?: string
  client_identifier: string
  status: string
  created_at: string
  updated_at: string
}

export interface Category {
  id: string
  name: string
  description?: string
  documentCount: number
  created_at: string
}

export interface Document {
  id: string
  title: string
  file_path?: string
  created_at: string
  categories: { name: string }
}

export const getAdminStats = async () => {
  try {
    const response = await axios.get(`${API_BASE}/admin/stats`)
    return response.data
  } catch (error) {
    console.error('Error fetching admin stats:', error)
    throw error
  }
}

export const getAllClients = async () => {
  try {
    const response = await axios.get(`${API_BASE}/admin/clients`)
    return response.data
  } catch (error) {
    console.error('Error fetching clients:', error)
    throw error
  }
}

export const getAllCategories = async () => {
  try {
    const response = await axios.get(`${API_BASE}/admin/categories`)
    return response.data
  } catch (error) {
    console.error('Error fetching categories:', error)
    throw error
  }
}

export const getAllDocuments = async (page = 1, limit = 20) => {
  try {
    const response = await axios.get(`${API_BASE}/admin/documents`, {
      params: { page, limit }
    })
    return response.data
  } catch (error) {
    console.error('Error fetching documents:', error)
    throw error
  }
}

export const getChatSessions = async () => {
  try {
    const response = await axios.get(`${API_BASE}/admin/sessions`)
    return response.data
  } catch (error) {
    console.error('Error fetching chat sessions:', error)
    throw error
  }
}

// Category Access Management
export interface CategoryAccess {
  hasRestrictions: boolean
  accessibleCategories: Category[]
  allCategories: (Category & { hasAccess: boolean })[]
}

export const getClientCategories = async (clientId: string) => {
  try {
    const response = await axios.get(`${API_BASE}/admin/clients/${clientId}/categories`)
    return response.data
  } catch (error) {
    console.error('Error fetching client categories:', error)
    throw error
  }
}

export const updateClientCategories = async (clientId: string, categoryIds: string[]) => {
  try {
    const response = await axios.put(`${API_BASE}/admin/clients/${clientId}/categories`, {
      categoryIds
    })
    return response.data
  } catch (error) {
    console.error('Error updating client categories:', error)
    throw error
  }
}

export const getCategoryAccessSummary = async () => {
  try {
    const response = await axios.get(`${API_BASE}/admin/category-access-summary`)
    return response.data
  } catch (error) {
    console.error('Error fetching category access summary:', error)
    throw error
  }
}
