export type Department = {
  id: string
  url: string
  name: string | null
  submitted_by: string | null
  created_at: string
}

export type Swipe = {
  id: string
  user_id: string
  department_id: string
  direction: 'left' | 'right'
  created_at: string
}

export type Match = {
  id: string
  department_id: string
  user1_id: string
  user2_id: string
  created_at: string
  departments?: Department
}
