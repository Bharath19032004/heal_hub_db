
import { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ActionCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  color: 'blue' | 'green' | 'purple' | 'orange';
  onClick?: () => void;
}

const ActionCard = ({ title, description, icon: Icon, color, onClick }: ActionCardProps) => {
  const colorClasses = {
    blue: 'bg-blue-50 hover:bg-blue-100 text-blue-700',
    green: 'bg-green-50 hover:bg-green-100 text-green-700',
    purple: 'bg-purple-50 hover:bg-purple-100 text-purple-700',
    orange: 'bg-orange-50 hover:bg-orange-100 text-orange-700'
  };

  return (
    <Button
      variant="ghost"
      className={`h-auto p-6 ${colorClasses[color]} flex flex-col items-start space-y-3 hover:scale-105 transition-all duration-200`}
      onClick={onClick}
    >
      <div className="flex items-center space-x-3 w-full">
        <Icon className="h-8 w-8" />
        <div className="flex-1 text-left">
          <h3 className="font-semibold text-lg">{title}</h3>
          <p className="text-sm opacity-80 mt-1">{description}</p>
        </div>
      </div>
    </Button>
  );
};

export default ActionCard;
