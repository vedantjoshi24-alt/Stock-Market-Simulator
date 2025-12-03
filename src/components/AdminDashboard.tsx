import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Badge } from './ui/badge';
import { storage } from '../utils/storage';
import { simulationEngine } from '../utils/simulation';
import { analyticsEngine } from '../utils/analytics';
import { CrisisEvent, MarketSnapshot } from '../types';
import { toast } from "sonner" ;
import { Download, PlayCircle, Plus, Calendar, Users, TrendingUp, Trash2 } from 'lucide-react';
export function AdminDashboard() {
  const [snapshot, setSnapshot] = useState<MarketSnapshot | null>(null);
  const [crises, setCrises] = useState<CrisisEvent[]>([]);
  const [isCreateCrisisOpen, setIsCreateCrisisOpen] = useState(false);
  const [userCount, setUserCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  // Crisis form state
  const [crisisTitle, setCrisisTitle] = useState('');
  const [crisisDescription, setCrisisDescription] = useState('');
  const [crisisSector, setCrisisSector] = useState('');
  const [crisisImpact, setCrisisImpact] = useState('-0.10');
  const [crisisStartDay, setCrisisStartDay] = useState('1');
  const [crisisEndDay, setCrisisEndDay] = useState('3');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const activeSnapshot = await storage.getActiveSnapshot();
      setSnapshot(activeSnapshot);

      if (activeSnapshot) {
        const allCrises = await storage.getCrisisEvents();
        const snapshotCrises = allCrises.filter(c => c.snapshotId === activeSnapshot.id);
        setCrises(snapshotCrises);
      }

      const users = await storage.getUsers();
      const regularUsers = users.filter(u => u.role === 'user');
      setUserCount(regularUsers.length);
    } catch (error) {
      console.error('Error loading admin data:', error);
      toast.error('Failed to load admin dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleImportPrices = async () => {
    try {
      setProcessing(true);
      await simulationEngine.importMondayPrices();
      toast.success('Monday prices imported successfully');
      await loadData();
    } catch (error) {
      console.error('Error importing prices:', error);
      toast.error('Failed to import prices');
    } finally {
      setProcessing(false);
    }
  };

  const handleStartSimulation = async () => {
    try {
      setProcessing(true);
      const newSnapshot = await simulationEngine.createNewSnapshot();
      setSnapshot(newSnapshot);
      toast.success('New simulation week started');
      await loadData();
    } catch (error) {
      console.error('Error starting simulation:', error);
      toast.error('Failed to start simulation');
    } finally {
      setProcessing(false);
    }
  };

  const handleAdvanceDay = async () => {
    try {
      setProcessing(true);
      const success = await simulationEngine.advanceDay();
      if (success) {
        toast.success('Advanced to next day');
        await loadData();
      } else {
        toast.error('Cannot advance day (already at day 5 or no active simulation)');
      }
    } catch (error) {
      console.error('Error advancing day:', error);
      toast.error('Failed to advance day');
    } finally {
      setProcessing(false);
    }
  };

  const handleGenerateReport = async () => {
    if (!snapshot) {
      toast.error('No active simulation');
      return;
    }

    if (snapshot.currentDay < 5) {
      toast.error('Wait until day 5 to generate report');
      return;
    }

    try {
      setProcessing(true);
      await analyticsEngine.generateWeeklySummary(snapshot.id);
      toast.success('Weekly report generated');
    } catch (error) {
      console.error('Error generating report:', error);
      toast.error('Failed to generate report');
    } finally {
      setProcessing(false);
    }
  };

  const handleCreateCrisis = async () => {
    if (!snapshot) {
      toast.error('Start a simulation first');
      return;
    }

    if (!crisisTitle || !crisisDescription || !crisisSector) {
      toast.error('Please fill all fields');
      return;
    }

    try {
      setProcessing(true);
      const newCrisis: CrisisEvent = {
        id: `crisis-${Date.now()}`,
        snapshotId: snapshot.id,
        title: crisisTitle,
        description: crisisDescription,
        sector: crisisSector,
        impactStrength: parseFloat(crisisImpact),
        startDay: parseInt(crisisStartDay),
        endDay: parseInt(crisisEndDay),
        createdAt: Date.now(),
      };

      await storage.addCrisisEvent(newCrisis);
      
      // Regenerate simulation with new crisis
      await simulationEngine.generateSimulation(snapshot);
      
      toast.success('Crisis event created');
      setIsCreateCrisisOpen(false);
      resetCrisisForm();
      await loadData();
    } catch (error) {
      console.error('Error creating crisis:', error);
      toast.error('Failed to create crisis');
    } finally {
      setProcessing(false);
    }
  };

  const handleDeleteCrisis = async (crisisId: string) => {
    try {
      setProcessing(true);
      const allCrises = await storage.getCrisisEvents();
      const filtered = allCrises.filter(c => c.id !== crisisId);
      
      // We need to update the crisis events for this snapshot
      // Since we can't directly save filtered list, we'd need a delete method
      // For now, let's just inform the user
      toast.error('Direct delete not supported yet. Please recreate simulation.');
      
      // Alternative: Could reload without this crisis by regenerating
      if (snapshot) {
        const snapshotCrises = filtered.filter(c => c.snapshotId === snapshot.id);
        await simulationEngine.generateSimulation(snapshot);
      }
      
      await loadData();
    } catch (error) {
      console.error('Error deleting crisis:', error);
      toast.error('Failed to delete crisis');
    } finally {
      setProcessing(false);
    }
  };

  const resetCrisisForm = () => {
    setCrisisTitle('');
    setCrisisDescription('');
    setCrisisSector('');
    setCrisisImpact('-0.10');
    setCrisisStartDay('1');
    setCrisisEndDay('3');
  };

  const sectors = ['IT', 'Banking', 'Energy', 'FMCG', 'Telecom', 'Infrastructure', 'Automobile'];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Admin Controls */}
      <Card>
        <CardHeader>
          <CardTitle>Simulation Controls</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Button 
              onClick={handleImportPrices} 
              disabled={processing}
              className="flex items-center gap-2"
            >
              <Download className="size-4" />
              Import Monday Prices
            </Button>
            <Button 
              onClick={handleStartSimulation} 
              disabled={processing}
              className="flex items-center gap-2"
            >
              <PlayCircle className="size-4" />
              Start New Week
            </Button>
            <Button 
              onClick={handleAdvanceDay} 
              disabled={processing || !snapshot}
              className="flex items-center gap-2"
            >
              <Calendar className="size-4" />
              Advance Day
            </Button>
            <Button 
              onClick={handleGenerateReport} 
              disabled={processing || !snapshot || snapshot.currentDay < 5}
              className="flex items-center gap-2"
            >
              <TrendingUp className="size-4" />
              Generate Report
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Status Cards */}
      <div className="grid md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-gray-500">Simulation Status</CardTitle>
          </CardHeader>
          <CardContent>
            {snapshot ? (
              <div>
                <p className="text-2xl text-gray-900">Day {snapshot.currentDay} / 5</p>
                <Badge className="mt-2" variant={snapshot.isActive ? 'default' : 'secondary'}>
                  {snapshot.isActive ? 'Active' : 'Completed'}
                </Badge>
              </div>
            ) : (
              <p className="text-lg text-gray-500">No active simulation</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-gray-500">Total Users</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Users className="size-5 text-blue-600" />
              <p className="text-2xl text-gray-900">{userCount}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-gray-500">Active Crises</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl text-gray-900">{crises.length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Crisis Management */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Crisis Events</CardTitle>
            <Button 
              onClick={() => setIsCreateCrisisOpen(true)} 
              disabled={!snapshot || processing}
              className="flex items-center gap-2"
            >
              <Plus className="size-4" />
              Create Crisis
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {crises.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>No crisis events created yet</p>
              <p className="text-sm">Create crisis events to affect market simulation</p>
            </div>
          ) : (
            <div className="space-y-3">
              {crises.map(crisis => (
                <div key={crisis.id} className="border rounded-lg p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="text-gray-900">{crisis.title}</h4>
                        <Badge variant={crisis.impactStrength < 0 ? 'destructive' : 'default'}>
                          {crisis.sector}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">{crisis.description}</p>
                      <div className="flex gap-4 text-sm text-gray-500">
                        <span>Impact: {crisis.impactStrength > 0 ? '+' : ''}{(crisis.impactStrength * 100).toFixed(1)}%</span>
                        <span>Days: {crisis.startDay} - {crisis.endDay}</span>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteCrisis(crisis.id)}
                      disabled={processing}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Crisis Dialog */}
      <Dialog open={isCreateCrisisOpen} onOpenChange={setIsCreateCrisisOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create Crisis Event</DialogTitle>
            <DialogDescription>
              Define a new crisis event to influence the market simulation
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div>
              <Label htmlFor="title">Crisis Title</Label>
              <Input
                id="title"
                value={crisisTitle}
                onChange={(e) => setCrisisTitle(e.target.value)}
                placeholder="e.g., Major IT Sector Breach"
                disabled={processing}
              />
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={crisisDescription}
                onChange={(e) => setCrisisDescription(e.target.value)}
                placeholder="Describe the crisis event..."
                rows={3}
                disabled={processing}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="sector">Affected Sector</Label>
                <Select value={crisisSector} onValueChange={setCrisisSector} disabled={processing}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select sector" />
                  </SelectTrigger>
                  <SelectContent>
                    {sectors.map(sector => (
                      <SelectItem key={sector} value={sector}>
                        {sector}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="impact">Impact Strength</Label>
                <Input
                  id="impact"
                  type="number"
                  step="0.01"
                  value={crisisImpact}
                  onChange={(e) => setCrisisImpact(e.target.value)}
                  placeholder="-0.10 (negative) or 0.05 (positive)"
                  disabled={processing}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Negative for crisis, positive for boom (e.g., -0.10 = -10%)
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="startDay">Start Day</Label>
                <Input
                  id="startDay"
                  type="number"
                  min="0"
                  max="5"
                  value={crisisStartDay}
                  onChange={(e) => setCrisisStartDay(e.target.value)}
                  disabled={processing}
                />
              </div>

              <div>
                <Label htmlFor="endDay">End Day</Label>
                <Input
                  id="endDay"
                  type="number"
                  min="0"
                  max="5"
                  value={crisisEndDay}
                  onChange={(e) => setCrisisEndDay(e.target.value)}
                  disabled={processing}
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => {
                setIsCreateCrisisOpen(false);
                resetCrisisForm();
              }}
              disabled={processing}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleCreateCrisis}
              disabled={processing}
            >
              {processing ? 'Creating...' : 'Create Crisis'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
