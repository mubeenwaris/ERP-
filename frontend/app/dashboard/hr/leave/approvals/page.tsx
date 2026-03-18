"use client"

import { useState, useEffect } from "react"
import { toast } from 'react-hot-toast'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { apiClient } from "@/lib/api-client"

interface LeaveApproval {
  id: string
  employee: {
    id: string
    firstName: string
    lastName: string
    employeeCode: string
  }
  leaveType: {
    id: string
    name: string
  }
  startDate: string
  endDate: string
  totalDays: number
  reason: string | null
  status: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED"
  createdAt: string
  approvalLevel: number
}

export default function LeaveApprovalsPage() {
  const [approvals, setApprovals] = useState<LeaveApproval[]>([])
  const [loading, setLoading] = useState(true)
  const [rejectingId, setRejectingId] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState("")
  const [showRejectDialog, setShowRejectDialog] = useState(false)

  useEffect(() => {
    console.log("Approvals page mounted, loading data...")
    loadApprovals()
  }, [])

  // Force refresh every 10 seconds to ensure data is current
  useEffect(() => {
    const interval = setInterval(() => {
      console.log("Auto-refreshing approvals...")
      loadApprovals()
    }, 10000)
    
    return () => clearInterval(interval)
  }, [])

  const loadApprovals = async () => {
    try {
      setLoading(true)
      console.log("Loading approvals without approverId parameter...")
      
      // Get pending approvals for current user (backend will resolve from JWT token)
      const response = await apiClient.get(`/hr/leave/approvals/pending?t=${Date.now()}`)
      console.log("Approvals response:", response.data)
      
      // Ensure we always have an array
      const approvalsData = Array.isArray(response.data) ? response.data : []
      setApprovals(approvalsData)
      
      if (approvalsData.length === 0) {
        console.log("No pending approvals found")
      } else {
        console.log(`Found ${approvalsData.length} pending approvals`)
      }
    } catch (error) {
      console.error("Failed to load leave approvals", error)
      toast.error("Failed to load leave approvals")
      setApprovals([]) // Ensure empty array on error
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (approvalId: string) => {
    console.log("Approving leave request:", approvalId)
    try {
      await apiClient.post(`/hr/leave/approvals/${approvalId}/approve`, {
        remarks: ""
      })
      
      toast.success("Leave request approved successfully")
      console.log("Approval successful, reloading approvals...")
      
      // Reload approvals list
      loadApprovals()
    } catch (error) {
      console.error("Failed to approve leave request", error)
      toast.error("Failed to approve leave request")
    }
  }

  const handleReject = async () => {
    console.log("Rejecting leave request:", rejectingId, "Reason:", rejectReason)
    if (!rejectingId || !rejectReason.trim()) return

    try {
      await apiClient.post(`/hr/leave/approvals/${rejectingId}/reject`, {
        reason: rejectReason
      })
      
      toast.success("Leave request rejected successfully")
      console.log("Rejection successful, reloading approvals...")
      
      // Reset and close dialog
      setRejectingId(null)
      setRejectReason("")
      setShowRejectDialog(false)
      
      // Reload approvals list
      loadApprovals()
    } catch (error) {
      console.error("Failed to reject leave request", error)
      toast.error("Failed to reject leave request")
    }
  }

  const openRejectDialog = (approvalId: string) => {
    console.log("Opening reject dialog for:", approvalId)
    setRejectingId(approvalId)
    setRejectReason("")
    setShowRejectDialog(true)
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING":
        return <Badge variant="secondary">Pending</Badge>
      case "APPROVED":
        return <Badge variant="default">Approved</Badge>
      case "REJECTED":
        return <Badge variant="destructive">Rejected</Badge>
      case "CANCELLED":
        return <Badge variant="outline">Cancelled</Badge>
      default:
        return <Badge variant="secondary">{status}</Badge>
    }
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Leave Approvals</h2>
        <Button
          onClick={() => {
            console.log("Manual refresh clicked")
            loadApprovals()
          }}
          variant="outline"
          size="sm"
        >
          Refresh
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pending Leave Requests</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-8 text-center text-gray-500">
              Loading leave approvals...
            </div>
          ) : approvals.length === 0 ? (
            <div className="py-8 text-center text-gray-500">
              No pending leave requests to approve.
            </div>
          ) : (
            <div className="space-y-4">
              {approvals.map((approval) => (
                <div key={approval.id} className="border rounded-lg p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">
                          {approval.employee.firstName} {approval.employee.lastName}
                        </span>
                        <span className="text-sm text-gray-500">
                          ({approval.employee.employeeCode})
                        </span>
                        {getStatusBadge(approval.status)}
                      </div>
                      
                      <div className="text-sm text-gray-600">
                        <strong>Leave Type:</strong> {approval.leaveType.name}
                      </div>
                      
                      <div className="text-sm text-gray-600">
                        <strong>Duration:</strong> {approval.totalDays} day(s)
                      </div>
                      
                      <div className="text-sm text-gray-600">
                        <strong>Period:</strong>{" "}
                        {new Date(approval.startDate).toLocaleDateString()} -{" "}
                        {new Date(approval.endDate).toLocaleDateString()}
                      </div>
                      
                      {approval.reason && (
                        <div className="text-sm text-gray-600">
                          <strong>Reason:</strong> {approval.reason}
                        </div>
                      )}
                      
                      <div className="text-sm text-gray-500">
                        <strong>Applied:</strong>{" "}
                        {new Date(approval.createdAt).toLocaleString()}
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      <Button
                        onClick={() => {
                          console.log("Approve button clicked for:", approval.id, "Status:", approval.status)
                          handleApprove(approval.id)
                        }}
                        disabled={approval.status !== "PENDING"}
                        size="sm"
                        className={approval.status === "PENDING" ? "cursor-pointer" : "cursor-not-allowed opacity-50"}
                      >
                        Approve
                      </Button>
                      
                      <Button
                        onClick={() => {
                          console.log("Reject button clicked for:", approval.id, "Status:", approval.status)
                          openRejectDialog(approval.id)
                        }}
                        disabled={approval.status !== "PENDING"}
                        variant="outline"
                        size="sm"
                        className={approval.status === "PENDING" ? "cursor-pointer" : "cursor-not-allowed opacity-50"}
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reject Dialog */}
      {showRejectDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Reject Leave Request</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Reason for Rejection
                </label>
                <Textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Please provide a reason for rejecting this leave request..."
                  rows={4}
                  className="w-full"
                />
              </div>
              
              <div className="flex gap-2 justify-end">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowRejectDialog(false)
                    setRejectingId(null)
                    setRejectReason("")
                  }}
                >
                  Cancel
                </Button>
                
                <Button
                  onClick={handleReject}
                  disabled={!rejectReason.trim()}
                >
                  Reject Leave
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
