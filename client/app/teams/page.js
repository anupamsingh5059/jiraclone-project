"use client";

import { useState, useEffect } from "react";
import { Plus, Edit2, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { api } from "@/redux/api";
import CreateTeamModal from "@/components/teams/CreateTeamModal";
import DeleteTeamDialog from "@/components/teams/DeleteTeamDialog";
import TeamMembersDisplay from "@/components/teams/TeamMembersDisplay";

export default function TeamsPage() {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState(null);

  useEffect(() => {
    fetchTeams();
  }, []);

  const fetchTeams = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await api.getAllTeams({ limit: 100 });
      if (response.success) {
        setTeams(response.data || []);
      } else {
        setError("Failed to fetch teams");
      }
    } catch (err) {
      console.error("Failed to fetch teams:", err);
      setError(err?.message || "Failed to fetch teams");
    } finally {
      setLoading(false);
    }
  };

  const handleTeamSuccess = () => {
    fetchTeams();
    setTeamModalOpen(false);
    setSelectedTeam(null);
  };

  const handleCreate = () => {
    setSelectedTeam(null);
    setTeamModalOpen(true);
  };

  const handleEdit = (team) => {
    setSelectedTeam(team);
    setTeamModalOpen(true);
  };

  const handleDelete = (team) => {
    setSelectedTeam(team);
    setDeleteDialogOpen(true);
  };

  const handleDeleteSuccess = () => {
    fetchTeams();
    setDeleteDialogOpen(false);
    setSelectedTeam(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading teams...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Teams</h1>
          <p className="text-muted-foreground mt-1">
            Manage teams and assign users to collaborate on projects
          </p>
        </div>
        <Button onClick={handleCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Create Team
        </Button>
      </div>

      {error && (
        <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md">
          {error}
        </div>
      )}

      {teams.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No teams yet</h3>
            <p className="text-muted-foreground text-center mb-4">
              Get started by creating your first team
            </p>
            <Button onClick={handleCreate}>
              <Plus className="h-4 w-4 mr-2" />
              Create Team
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {teams.map((team) => (
            <Card key={team.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold">{team.name}</h3>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEdit(team)}
                      className="h-8 w-8 p-0"
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(team)}
                      className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-medium mb-2">
                      Members ({team.members?.length || 0})
                    </p>
                    <TeamMembersDisplay
                      members={team.members}
                      team={team}
                      maxVisible={4}
                    />
                  </div>
                  {team.createdBy && (
                    <div className="pt-2 border-t">
                      <p className="text-xs text-muted-foreground">
                        Created by {team.createdBy.fullname}
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <CreateTeamModal
        open={teamModalOpen}
        onOpenChange={setTeamModalOpen}
        team={selectedTeam}
        onSuccess={handleTeamSuccess}
      />

      {selectedTeam && (
        <DeleteTeamDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          team={selectedTeam}
          onSuccess={handleDeleteSuccess}
        />
      )}
    </div>
  );
}
