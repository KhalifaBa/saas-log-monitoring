import { useState } from "react";
import { Link } from "wouter";
import { format } from "date-fns";
import { Plus, Trash2, Key, Server, Settings2 } from "lucide-react";
import { 
  useListServices, getListServicesQueryKey,
  useCreateService,
  useDeleteService
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function Services() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [createOpen, setCreateOpen] = useState(false);
  const [newServiceName, setNewServiceName] = useState("");
  const [newServiceDesc, setNewServiceDesc] = useState("");
  const [createdApiKey, setCreatedApiKey] = useState<string | null>(null);

  const { data: services, isLoading } = useListServices({
    query: { queryKey: getListServicesQueryKey() }
  });

  const createMutation = useCreateService({
    mutation: {
      onSuccess: (data) => {
        setCreatedApiKey(data.apiKey);
        queryClient.invalidateQueries({ queryKey: getListServicesQueryKey() });
        setNewServiceName("");
        setNewServiceDesc("");
        toast({ title: "Service created", description: `${data.name} has been added.` });
      },
      onError: (err: any) => {
        toast({ title: "Failed to create service", description: err.message, variant: "destructive" });
      }
    }
  });

  const deleteMutation = useDeleteService({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListServicesQueryKey() });
        toast({ title: "Service deleted" });
      }
    }
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newServiceName) return;
    createMutation.mutate({ data: { name: newServiceName, description: newServiceDesc } });
  };

  const copyApiKey = () => {
    if (createdApiKey) {
      navigator.clipboard.writeText(createdApiKey);
      toast({ title: "API Key copied to clipboard" });
    }
  };

  return (
    <div className="flex-1 overflow-auto p-6 space-y-6 bg-background">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold tracking-tight">Services</h1>
          <p className="text-muted-foreground text-sm">Manage your monitored applications and API keys.</p>
        </div>

        <Dialog open={createOpen} onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) setCreatedApiKey(null);
        }}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="size-4" />
              Add Service
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            {createdApiKey ? (
              <div className="space-y-4">
                <DialogHeader>
                  <DialogTitle className="text-primary flex items-center gap-2">
                    <Key className="size-5" />
                    Service Created Successfully
                  </DialogTitle>
                  <DialogDescription>
                    Please copy this API key now. You won't be able to see it again!
                  </DialogDescription>
                </DialogHeader>
                <div className="p-4 bg-muted/50 rounded-md border border-border">
                  <code className="text-sm font-mono break-all text-primary-foreground select-all">{createdApiKey}</code>
                </div>
                <DialogFooter>
                  <Button onClick={copyApiKey} variant="secondary" className="w-full">Copy to Clipboard</Button>
                  <Button onClick={() => setCreateOpen(false)} className="w-full mt-2 sm:mt-0">Done</Button>
                </DialogFooter>
              </div>
            ) : (
              <form onSubmit={handleCreate}>
                <DialogHeader>
                  <DialogTitle>Create New Service</DialogTitle>
                  <DialogDescription>
                    Add a new application to monitor. We'll generate an API key for ingestion.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="name">Service Name</Label>
                    <Input 
                      id="name" 
                      placeholder="e.g. payment-worker" 
                      value={newServiceName}
                      onChange={(e) => setNewServiceName(e.target.value)}
                      autoFocus
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="desc">Description (Optional)</Label>
                    <Textarea 
                      id="desc" 
                      placeholder="Handles Stripe webhooks..."
                      value={newServiceDesc}
                      onChange={(e) => setNewServiceDesc(e.target.value)}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={!newServiceName || createMutation.isPending}>
                    {createMutation.isPending ? "Creating..." : "Create Service"}
                  </Button>
                </DialogFooter>
              </form>
            )}
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {isLoading ? (
          [1,2,3].map(i => <Skeleton key={i} className="h-48 w-full rounded-xl" />)
        ) : services?.length === 0 ? (
          <div className="col-span-full py-12 text-center border border-dashed rounded-xl border-border bg-card/30">
            <Server className="size-10 mx-auto text-muted-foreground mb-4 opacity-50" />
            <h3 className="text-lg font-medium">No services yet</h3>
            <p className="text-sm text-muted-foreground mt-1 mb-4">Create your first service to start ingesting logs.</p>
            <Button onClick={() => setCreateOpen(true)} variant="outline">Add Service</Button>
          </div>
        ) : (
          services?.map(service => (
            <Card key={service.id} className="group bg-card/50 backdrop-blur hover:bg-card/80 transition-colors border-border/50 relative overflow-hidden flex flex-col">
              <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10">
                      <Trash2 className="size-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will permanently delete the service <strong>{service.name}</strong> and all its associated logs. This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction 
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        onClick={() => deleteMutation.mutate({ id: service.id })}
                      >
                        Delete Service
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
              
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Server className="size-4 text-primary" />
                  <Link href={`/services/${service.id}`} className="hover:underline">{service.name}</Link>
                </CardTitle>
                <CardDescription className="font-mono text-xs">
                  {service.slug}
                </CardDescription>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground flex-1">
                {service.description || "No description provided."}
                <div className="mt-4 text-xs font-mono">
                  Created {format(new Date(service.createdAt), "MMM d, yyyy")}
                </div>
              </CardContent>
              <CardFooter className="pt-3 border-t border-border/50 bg-muted/20">
                <Link href={`/services/${service.id}`} className="w-full">
                  <Button variant="secondary" className="w-full gap-2">
                    <Settings2 className="size-4" />
                    View Details & Logs
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}