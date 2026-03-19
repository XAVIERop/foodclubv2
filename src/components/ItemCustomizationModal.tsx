import { useState } from 'react';
import * as React from 'react';
import { Button } from './ui/button';
import { Dialog, DialogContent } from './ui/dialog';
import { Badge } from './ui/badge';
import { Plus, Minus, Leaf, ChefHat, Snowflake, Check, StickyNote, Droplets, Sun } from 'lucide-react';

interface Portion {
  id: string;
  name: string;
  price: number;
  is_available: boolean;
  out_of_stock: boolean;
}

interface AddOn {
  id: string;
  name: string;
  price: number;
  is_available: boolean;
  max_selection?: number;
}

interface GroupedMenuItem {
  baseName: string;
  category: string;
  description: string;
  preparation_time: number;
  is_vegetarian: boolean;
  portions: Portion[];
}

interface PizzaCrustOption {
  id: string;
  name: string;
  size: string;
  price: number;
  is_available: boolean;
  out_of_stock: boolean;
}

interface ItemCustomizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: GroupedMenuItem | null;
  addOns?: AddOn[];
  pizzaCrustOptions?: PizzaCrustOption[];
  selectedPortionSize?: string;
  cafe?: any; // Add cafe prop to determine if it's Let's Go Live
  onAddToCart: (item: GroupedMenuItem, selectedPortion: string, selectedAddOns: string[], quantity: number, notes: string) => void;
}

type OptionCardConfig = { icon: React.ReactNode; color: string; bg: string; border: string; desc: string };

const chaapTypeConfig: Record<string, OptionCardConfig> = {
  Masala: {
    icon: null,
    color: 'text-red-600',
    bg: 'bg-red-50',
    border: 'border-red-200 ring-red-500',
    desc: 'Bold & spicy',
  },
  Malai: {
    icon: null,
    color: 'text-amber-600',
    bg: 'bg-amber-50',
    border: 'border-amber-200 ring-amber-500',
    desc: 'Rich & creamy',
  },
  Afghani: {
    icon: null,
    color: 'text-emerald-600',
    bg: 'bg-emerald-50',
    border: 'border-emerald-200 ring-emerald-500',
    desc: 'Smoky & mild',
  },
};

const pastaSauceConfig: Record<string, OptionCardConfig> = {
  'Pink Sauce': {
    icon: <Droplets className="w-5 h-5" />,
    color: 'text-pink-600',
    bg: 'bg-pink-50',
    border: 'border-pink-200 ring-pink-500',
    desc: 'Best of both',
  },
  'Red Sauce': {
    icon: <Sun className="w-5 h-5" />,
    color: 'text-red-600',
    bg: 'bg-red-50',
    border: 'border-red-200 ring-red-500',
    desc: 'Tangy tomato',
  },
  'White Sauce': {
    icon: <Snowflake className="w-5 h-5" />,
    color: 'text-slate-500',
    bg: 'bg-slate-50',
    border: 'border-slate-200 ring-slate-500',
    desc: 'Creamy & smooth',
  },
};

const ItemCustomizationModal = ({ 
  isOpen, 
  onClose, 
  item, 
  addOns = [], 
  pizzaCrustOptions = [],
  selectedPortionSize,
  cafe,
  onAddToCart 
}: ItemCustomizationModalProps) => {
  const [selectedPortion, setSelectedPortion] = useState<string>('');
  const [selectedAddOns, setSelectedAddOns] = useState<string[]>([]);
  const [selectedCrust, setSelectedCrust] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  
  // Initialize selected portion when modal opens or item changes
  React.useEffect(() => {
    if (isOpen && item && item.portions.length > 0) {
      // If selectedPortionSize is provided, try to find matching portion
      if (selectedPortionSize) {
        const matchingPortion = item.portions.find((p: Portion) => 
          p.name.toLowerCase().includes(selectedPortionSize.toLowerCase()) ||
          selectedPortionSize.toLowerCase().includes(p.name.toLowerCase())
        );
        if (matchingPortion && !matchingPortion.out_of_stock) {
          setSelectedPortion(matchingPortion.id);
          return;
        }
      }
      // Otherwise, select first available portion
      const firstAvailable = item.portions.find((p: Portion) => !p.out_of_stock) || item.portions[0];
      if (firstAvailable) {
        setSelectedPortion(firstAvailable.id);
      }
    }
  }, [isOpen, item, selectedPortionSize]);

  // Structured selections for Let's Go Live pasta builder
  const pastaTypes = [
    'Macaroni', 'Penne', 'Fusilli', 'Spaghetti'
  ];
  const sauces = [
    'White Sauce', 'Red Sauce', 'Pink Sauce', 'Makhani Sauce', 'Kadhai Sauce', 'Bhuna Masala'
  ];
  const veggies = [
    'Broccoli', 'Green Pepper', 'Red Pepper', 'Yellow Pepper', 'Tomato',
    'Mushroom', 'Jalapeno', 'Corn', 'Zucchini', 'Baby Corn',
    'Black Olives', 'Red Paprika', 'Onion'
  ];
  const proteins = [
    'Spicy Chicken', 'Salami', 'Sausages', 'Herby Chicken'
  ];

  const [selectedPastaType, setSelectedPastaType] = useState<string>('');
  const [selectedSauce, setSelectedSauce] = useState<string>('');
  const [selectedVeggies, setSelectedVeggies] = useState<string[]>([]);
  const [selectedProtein, setSelectedProtein] = useState<string>('');
  const [selectedChaapType, setSelectedChaapType] = useState<string>('');
  const [selectedChaapType2, setSelectedChaapType2] = useState<string>('');
  const [selectedMealPasta, setSelectedMealPasta] = useState<string>('');
  const [selectedMealSandwich, setSelectedMealSandwich] = useState<string>('');
  const [selectedMealShake, setSelectedMealShake] = useState<string>('');
  const [selectedArrabiataSauce, setSelectedArrabiataSauce] = useState<string>('');
  const [selectedSideOption, setSelectedSideOption] = useState<string>('');

  if (!item) return null;

  const handleAddOnToggle = (addOnId: string, maxSelection?: number) => {
    setSelectedAddOns(prev => {
      const isSelected = prev.includes(addOnId);
      
      if (isSelected) {
        return prev.filter(id => id !== addOnId);
      } else {
        if (maxSelection && prev.length >= maxSelection) {
          return prev; // Don't add if max selection reached
        }
        return [...prev, addOnId];
      }
    });
  };

  const handleAddToCart = () => {
    if (!selectedPortion) return;

    // Build a structured summary as add-ons text for downstream notes
    const parts: string[] = [];
    if (selectedChaapType && selectedChaapType2) {
      parts.push(`Chaap 1: ${selectedChaapType}, Chaap 2: ${selectedChaapType2}`);
    } else if (selectedChaapType) {
      parts.push(`Chaap Type: ${selectedChaapType}`);
    }
    if (selectedMealPasta) parts.push(`Pasta: ${selectedMealPasta}`);
    if (selectedMealSandwich) parts.push(`Sandwich: ${selectedMealSandwich}`);
    if (selectedMealShake) parts.push(`Shake: ${selectedMealShake}`);
    if (selectedArrabiataSauce) parts.push(`Sauce: ${selectedArrabiataSauce}`);
    if (selectedSideOption) {
      const isFilling = item.baseName.toLowerCase().includes('tandoori parantha');
      parts.push(`${isFilling ? 'Filling' : 'Side'}: ${selectedSideOption}`);
    }
    if (selectedPastaType) parts.push(`Pasta: ${selectedPastaType}`);
    if (selectedSauce) parts.push(`Sauce: ${selectedSauce}`);
    if (selectedVeggies.length > 0) parts.push(`Veggies: ${selectedVeggies.join(', ')}`);
    if (!item.is_vegetarian && selectedProtein) parts.push(`Protein: ${selectedProtein}`);
    
    // Add crust info if selected
    if (selectedCrust && pizzaCrustOptions.length > 0) {
      const crust = pizzaCrustOptions.find(c => c.id === selectedCrust);
      if (crust) {
        parts.push(`Crust: ${crust.name}`);
      }
    }

    const consolidated = parts.length ? parts.join('; ') : '';
    const finalNotes = notes ? `${consolidated ? consolidated + '; ' : ''}${notes}` : consolidated;

    onAddToCart(item, selectedPortion, selectedAddOns, quantity, finalNotes);
    onClose();
    
    // Reset form
    setSelectedPortion('');
    setSelectedAddOns([]);
    setSelectedCrust('');
    setQuantity(1);
    setNotes('');
    setSelectedPastaType('');
    setSelectedSauce('');
    setSelectedVeggies([]);
    setSelectedProtein('');
    setSelectedChaapType('');
    setSelectedChaapType2('');
    setSelectedMealPasta('');
    setSelectedMealSandwich('');
    setSelectedMealShake('');
    setSelectedArrabiataSauce('');
    setSelectedSideOption('');
  };

  const getTotalPrice = () => {
    const portion = item.portions.find(p => p.id === selectedPortion);
    if (!portion) return 0;
    
    const addOnPrice = selectedAddOns.reduce((total, addOnId) => {
      const addOn = addOns.find(a => a.id === addOnId);
      return total + (addOn?.price || 0);
    }, 0);
    
    // Add crust price if selected
    const crustPrice = selectedCrust && pizzaCrustOptions.length > 0
      ? (pizzaCrustOptions.find(c => c.id === selectedCrust)?.price || 0)
      : 0;
    
    return (portion.price + addOnPrice + crustPrice) * quantity;
  };
  
  // Get available crust options based on selected portion size
  const getAvailableCrusts = () => {
    if (!selectedPortion || pizzaCrustOptions.length === 0) return [];
    
    const portion = item.portions.find(p => p.id === selectedPortion);
    if (!portion) return [];
    
    const portionName = portion.name.toLowerCase();
    const isRegular = portionName.includes('regular') || portionName.includes('reg');
    const isMedium = portionName.includes('medium') || portionName.includes('med');
    
    return pizzaCrustOptions.filter((crust: PizzaCrustOption) => {
      if (isRegular) return crust.size === 'Regular';
      if (isMedium) return crust.size === 'Medium';
      return false;
    });
  };
  
  const availableCrusts = getAvailableCrusts();

  const selectedPortionData = item.portions.find(p => p.id === selectedPortion);
  
  // Determine if this is a Let's Go Live pasta item
  const isLetsGoLive = cafe?.name === "Let's Go Live";
  const isPastaItem = (item.category || '').toLowerCase().includes('pasta');
  const showPastaBuilder = isLetsGoLive && isPastaItem;

  // Determine if this is a Shake Stories combo item
  const isShakeStories = cafe?.name?.toLowerCase().includes('shake stories');
  const itemNameLower = item.baseName.toLowerCase();
  const isChaapCombo = itemNameLower.includes('chaap combo') || itemNameLower.includes('chaap party');
  const isPastaMealCombo = itemNameLower.includes('pasta meal');
  const isSnackShakeCombo = itemNameLower.includes('snack') && itemNameLower.includes('shake');
  const showChaapTypeSelector = isShakeStories && isChaapCombo;
  const showPastaMealSelector = isShakeStories && isPastaMealCombo;
  const showSnackShakeSelector = isShakeStories && isSnackShakeCombo;
  const chaapTypes = ['Masala', 'Malai', 'Afghani'];
  const pastaSauceTypes = ['Pink Sauce', 'Red Sauce', 'White Sauce'];
  const sandwichOptions = [
    'Bombay Sandwich', 'Cheese Corn Sandwich', 'Garlic Grill Sandwich',
    'Paneer Cheese Sandwich', 'Paneer Grill Sandwich', 'Veg Grill Sandwich', 'Veg Sandwich'
  ];
  const shakeOptions = [
    'Black Current Shake', 'Butterscotch Shake', 'Chocolate Shake',
    'Kit Kat Shake', 'Oreo Shake', 'Paan Shake',
    'Pineapple Shake', 'Strawberry Shake', 'Vanilla Shake'
  ];
  // Combo 2 "Chaap Party Pack" has 2 chaaps; Combo 1 "Chaap Combo" has 1
  const chaapCount = itemNameLower.includes('party') ? 2 : 1;

  const chaapValid = showChaapTypeSelector
    ? chaapCount === 2
      ? !!(selectedChaapType && selectedChaapType2)
      : !!selectedChaapType
    : true;

  const pastaMealValid = showPastaMealSelector ? !!selectedMealPasta : true;
  const snackShakeValid = showSnackShakeSelector ? !!(selectedMealSandwich && selectedMealShake) : true;

  // House of Tikka's - Pasta Arrabiata sauce selection
  const isHouseOfTikkas = cafe?.name?.toLowerCase().includes('house of tikka');
  const isArrabiataPasta = itemNameLower.includes('pasta arrabiata') || (itemNameLower.includes('arrabiata') && itemNameLower.includes('red/white'));
  const showArrabiataSauceSelector = isHouseOfTikkas && isArrabiataPasta;
  const arrabiataSauceOptions = ['Red Sauce', 'White Sauce'];
  const arrabiataSauceValid = showArrabiataSauceSelector ? !!selectedArrabiataSauce : true;

  // House of Tikka's - combo side selections
  const isChilliPaneerCombo = itemNameLower.includes('chilli paneer combo');
  const isCholeyChawalCombo = itemNameLower.includes('choley chawal combo');
  const isPaneerButterCombo = isHouseOfTikkas && itemNameLower.includes('paneer butter masala combo');
  const isVegManchurianCombo = itemNameLower.includes('veg manchurian combo');
  const showChilliPaneerSideSelector = isHouseOfTikkas && (isChilliPaneerCombo || isVegManchurianCombo);
  const showCholeyChawalSideSelector = isHouseOfTikkas && isCholeyChawalCombo;
  const showPaneerButterSideSelector = isPaneerButterCombo;
  const chilliPaneerSideOptions = ['Fried Rice', 'Noodle'];
  const choleyChawalSideOptions = ['Chawal', 'Plain Paratha'];
  const paneerButterSideOptions = ['Rice', '2 Lachcha Parantha'];
  const chilliPaneerSideValid = showChilliPaneerSideSelector ? !!selectedSideOption : true;
  const choleyChawalSideValid = showCholeyChawalSideSelector ? !!selectedSideOption : true;
  const paneerButterSideValid = showPaneerButterSideSelector ? !!selectedSideOption : true;

  // House of Tikka's - Noodle/Rice choice items
  const isNoodleRiceChoice = isHouseOfTikkas && itemNameLower.includes('noodle/rice');
  const showNoodleRiceSelector = isNoodleRiceChoice;
  const noodleRiceOptions = ['Noodle', 'Rice'];
  const noodleRiceValid = showNoodleRiceSelector ? !!selectedSideOption : true;

  // House of Tikka's - Dry/Gravy choice items
  const isDryGravyChoice = isHouseOfTikkas && itemNameLower.includes('dry/gravy');
  const showDryGravySelector = isDryGravyChoice;
  const dryGravyOptions = ['Dry', 'Gravy'];
  const dryGravyValid = showDryGravySelector ? !!selectedSideOption : true;

  // House of Tikka's - Tandoori Parantha filling choice
  const isTandooriParantha = isHouseOfTikkas && itemNameLower.includes('tandoori parantha');
  const showParanthaFillingSelector = isTandooriParantha;
  const paranthaFillingOptions = ['Aloo', 'Pyaaz', 'Gobhi', 'Mooli'];
  const paranthaFillingValid = showParanthaFillingSelector ? !!selectedSideOption : true;

  const isAddDisabled = !selectedPortion || 
    (showPastaBuilder && (!selectedPastaType || !selectedSauce)) || 
    !chaapValid || !pastaMealValid || !snackShakeValid || !arrabiataSauceValid || !chilliPaneerSideValid || !choleyChawalSideValid || !paneerButterSideValid || !noodleRiceValid || !dryGravyValid || !paranthaFillingValid;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md sm:max-w-lg p-0 overflow-hidden rounded-2xl border-0 shadow-2xl gap-0">
        {/* Header */}
              <div className="relative bg-gradient-to-br from-orange-500 to-orange-600 px-5 pt-5 pb-4">

          <div className="flex items-start gap-3">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                {item.is_vegetarian ? (
                  <span className="w-5 h-5 border-2 border-green-300 rounded-sm flex items-center justify-center bg-white/90">
                    <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
                  </span>
                ) : (
                  <span className="w-5 h-5 border-2 border-red-300 rounded-sm flex items-center justify-center bg-white/90">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                  </span>
                )}
                <Badge className="bg-white/20 text-white border-0 text-[10px] font-medium backdrop-blur-sm">
                  {item.category}
                </Badge>
              </div>
              <h2 className="text-xl font-bold text-white leading-tight">
                {item.baseName}
              </h2>
              {item.description && (
                <p className="text-white/80 text-sm mt-1.5 leading-relaxed">
                  {item.description}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="px-5 py-4 space-y-5 max-h-[60vh] overflow-y-auto">

          {/* Pasta Builder Sections - Only for Let's Go Live pasta items */}
          {showPastaBuilder && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Pasta Type */}
                <div>
                  <h3 className="font-semibold mb-3 text-orange-600">Pasta Type (Choose 1)</h3>
                  <div className="flex flex-wrap gap-2">
                    {pastaTypes.map(name => (
                      <Button
                        key={name}
                        variant={selectedPastaType === name ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setSelectedPastaType(name)}
                        className="rounded-full text-xs"
                      >
                        {name}
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Sauce */}
                <div>
                  <h3 className="font-semibold mb-3 text-orange-600">Sauce (Choose 1)</h3>
                  <div className="flex flex-wrap gap-2">
                    {sauces.map(name => (
                      <Button
                        key={name}
                        variant={selectedSauce === name ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setSelectedSauce(name)}
                        className="rounded-full text-xs"
                      >
                        {name}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Veggies */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-orange-600">Vegetables (Choose up to 3)</h3>
                  <Badge className="bg-orange-100 text-orange-700">{selectedVeggies.length}/3</Badge>
                </div>
                <div className="flex flex-wrap gap-2">
                  {veggies.map(name => {
                    const selected = selectedVeggies.includes(name);
                    const limitReached = !selected && selectedVeggies.length >= 3;
                    return (
                      <Button
                        key={name}
                        variant={selected ? 'default' : 'outline'}
                        size="sm"
                        disabled={limitReached}
                        onClick={() => {
                          setSelectedVeggies(prev => selected ? prev.filter(v => v !== name) : [...prev, name]);
                        }}
                        className="rounded-full text-xs"
                      >
                        {name}
                      </Button>
                    );
                  })}
                </div>
              </div>

              {/* Protein */}
              {!item.is_vegetarian && (
                <div>
                  <h3 className="font-semibold mb-3 text-orange-600">Non‑veg Protein (Choose 1, optional)</h3>
                  <div className="flex flex-wrap gap-2">
                    {proteins.map(name => (
                      <Button
                        key={name}
                        variant={selectedProtein === name ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setSelectedProtein(prev => prev === name ? '' : name)}
                        className="rounded-full text-xs"
                      >
                        {name}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Chaap Type Selection - Only for Shake Stories Chaap Combos */}
          {showChaapTypeSelector && (
            <div className="space-y-4">
              {/* Chaap 1 (or single chaap) */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <ChefHat className="w-4 h-4 text-orange-500" />
                  <h3 className="font-semibold text-gray-800 text-sm tracking-wide uppercase">
                    {chaapCount === 2 ? 'Chaap 1 — Choose Type' : 'Choose Chaap Type'}
                  </h3>
                  <Badge className="bg-orange-100 text-orange-600 border-0 text-[10px] font-semibold ml-auto">
                    Required
                  </Badge>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {chaapTypes.map(type => {
                    const config = chaapTypeConfig[type];
                    const isSelected = selectedChaapType === type;
                    return (
                      <button
                        key={type}
                        onClick={() => setSelectedChaapType(type)}
                        className={`
                          relative flex flex-col items-center gap-1.5 p-4 rounded-xl border-2 transition-all duration-200
                          ${isSelected 
                            ? `${config.bg} ${config.border} ring-2 shadow-md scale-[1.02]` 
                            : 'bg-white border-gray-200 hover:border-gray-300 hover:shadow-sm'
                          }
                        `}
                      >
                        {isSelected && (
                          <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center shadow-sm">
                            <Check className="w-3 h-3 text-white" />
                          </span>
                        )}
                        {config.icon && (
                          <span className={`${isSelected ? config.color : 'text-gray-400'} transition-colors`}>
                            {config.icon}
                          </span>
                        )}
                        <span className={`font-semibold text-sm ${isSelected ? 'text-gray-900' : 'text-gray-600'}`}>
                          {type}
                        </span>
                        <span className={`text-[10px] ${isSelected ? 'text-gray-500' : 'text-gray-400'}`}>
                          {config.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Chaap 2 — only for Combo 2 (Party Pack) */}
              {chaapCount === 2 && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <ChefHat className="w-4 h-4 text-orange-500" />
                    <h3 className="font-semibold text-gray-800 text-sm tracking-wide uppercase">
                      Chaap 2 — Choose Type
                    </h3>
                    <Badge className="bg-orange-100 text-orange-600 border-0 text-[10px] font-semibold ml-auto">
                      Required
                    </Badge>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {chaapTypes.map(type => {
                      const config = chaapTypeConfig[type];
                      const isSelected = selectedChaapType2 === type;
                      return (
                        <button
                          key={type}
                          onClick={() => setSelectedChaapType2(type)}
                          className={`
                            relative flex flex-col items-center gap-1.5 p-4 rounded-xl border-2 transition-all duration-200
                            ${isSelected 
                              ? `${config.bg} ${config.border} ring-2 shadow-md scale-[1.02]` 
                              : 'bg-white border-gray-200 hover:border-gray-300 hover:shadow-sm'
                            }
                          `}
                        >
                          {isSelected && (
                            <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center shadow-sm">
                              <Check className="w-3 h-3 text-white" />
                            </span>
                          )}
                          {config.icon && (
                            <span className={`${isSelected ? config.color : 'text-gray-400'} transition-colors`}>
                              {config.icon}
                            </span>
                          )}
                          <span className={`font-semibold text-sm ${isSelected ? 'text-gray-900' : 'text-gray-600'}`}>
                            {type}
                          </span>
                          <span className={`text-[10px] ${isSelected ? 'text-gray-500' : 'text-gray-400'}`}>
                            {config.desc}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Pasta Sauce Selection - Only for Shake Stories Pasta Meal Combo */}
          {showPastaMealSelector && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <ChefHat className="w-4 h-4 text-orange-500" />
                <h3 className="font-semibold text-gray-800 text-sm tracking-wide uppercase">
                  Choose Pasta
                </h3>
                <Badge className="bg-orange-100 text-orange-600 border-0 text-[10px] font-semibold ml-auto">
                  Required
                </Badge>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {pastaSauceTypes.map(type => {
                  const config = pastaSauceConfig[type];
                  const isSelected = selectedMealPasta === type;
                  return (
                    <button
                      key={type}
                      onClick={() => setSelectedMealPasta(type)}
                      className={`
                        relative flex flex-col items-center gap-1.5 p-4 rounded-xl border-2 transition-all duration-200
                        ${isSelected 
                          ? `${config.bg} ${config.border} ring-2 shadow-md scale-[1.02]` 
                          : 'bg-white border-gray-200 hover:border-gray-300 hover:shadow-sm'
                        }
                      `}
                    >
                      {isSelected && (
                        <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center shadow-sm">
                          <Check className="w-3 h-3 text-white" />
                        </span>
                      )}
                      <span className={`${isSelected ? config.color : 'text-gray-400'} transition-colors`}>
                        {config.icon}
                      </span>
                      <span className={`font-semibold text-sm ${isSelected ? 'text-gray-900' : 'text-gray-600'}`}>
                        {type.replace(' Sauce', '')}
                      </span>
                      <span className={`text-[10px] ${isSelected ? 'text-gray-500' : 'text-gray-400'}`}>
                        {config.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Sandwich & Shake Selection - Only for Shake Stories Snack & Shake Treat */}
          {showSnackShakeSelector && (
            <>
              {/* Sandwich Selection */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <ChefHat className="w-4 h-4 text-orange-500" />
                  <h3 className="font-semibold text-gray-800 text-sm tracking-wide uppercase">
                    Choose Sandwich
                  </h3>
                  <Badge className="bg-orange-100 text-orange-600 border-0 text-[10px] font-semibold ml-auto">
                    Required
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {sandwichOptions.map(name => {
                    const isSelected = selectedMealSandwich === name;
                    return (
                      <button
                        key={name}
                        onClick={() => setSelectedMealSandwich(name)}
                        className={`
                          relative flex items-center gap-2 p-3 rounded-xl border-2 transition-all duration-200 text-left
                          ${isSelected 
                            ? 'bg-orange-50 border-orange-300 ring-2 ring-orange-500 shadow-md' 
                            : 'bg-white border-gray-200 hover:border-gray-300 hover:shadow-sm'
                          }
                        `}
                      >
                        {isSelected && (
                          <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center shadow-sm">
                            <Check className="w-3 h-3 text-white" />
                          </span>
                        )}
                        <span className={`font-medium text-sm ${isSelected ? 'text-gray-900' : 'text-gray-600'}`}>
                          {name.replace(' Sandwich', '')}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Shake Selection */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Droplets className="w-4 h-4 text-purple-500" />
                  <h3 className="font-semibold text-gray-800 text-sm tracking-wide uppercase">
                    Choose Shake
                  </h3>
                  <Badge className="bg-purple-100 text-purple-600 border-0 text-[10px] font-semibold ml-auto">
                    Required
                  </Badge>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {shakeOptions.map(name => {
                    const isSelected = selectedMealShake === name;
                    return (
                      <button
                        key={name}
                        onClick={() => setSelectedMealShake(name)}
                        className={`
                          relative flex flex-col items-center gap-1 p-3 rounded-xl border-2 transition-all duration-200
                          ${isSelected 
                            ? 'bg-purple-50 border-purple-300 ring-2 ring-purple-500 shadow-md scale-[1.02]' 
                            : 'bg-white border-gray-200 hover:border-gray-300 hover:shadow-sm'
                          }
                        `}
                      >
                        {isSelected && (
                          <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-purple-500 rounded-full flex items-center justify-center shadow-sm">
                            <Check className="w-3 h-3 text-white" />
                          </span>
                        )}
                        <span className={`font-semibold text-xs text-center ${isSelected ? 'text-gray-900' : 'text-gray-600'}`}>
                          {name.replace(' Shake', '')}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* Arrabiata Sauce Selection - Only for House of Tikka's Pasta Arrabiata */}
          {showArrabiataSauceSelector && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <ChefHat className="w-4 h-4 text-orange-500" />
                <h3 className="font-semibold text-gray-800 text-sm tracking-wide uppercase">
                  Choose Sauce
                </h3>
                <Badge className="bg-orange-100 text-orange-600 border-0 text-[10px] font-semibold ml-auto">
                  Required
                </Badge>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {arrabiataSauceOptions.map(type => {
                  const config = pastaSauceConfig[type];
                  const isSelected = selectedArrabiataSauce === type;
                  return (
                    <button
                      key={type}
                      onClick={() => setSelectedArrabiataSauce(type)}
                      className={`
                        relative flex flex-col items-center gap-1.5 p-4 rounded-xl border-2 transition-all duration-200
                        ${isSelected 
                          ? `${config.bg} ${config.border} ring-2 shadow-md scale-[1.02]` 
                          : 'bg-white border-gray-200 hover:border-gray-300 hover:shadow-sm'
                        }
                      `}
                    >
                      {isSelected && (
                        <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center shadow-sm">
                          <Check className="w-3 h-3 text-white" />
                        </span>
                      )}
                      {config.icon && (
                        <span className={`${isSelected ? config.color : 'text-gray-400'} transition-colors`}>
                          {config.icon}
                        </span>
                      )}
                      <span className={`font-semibold text-sm ${isSelected ? 'text-gray-900' : 'text-gray-600'}`}>
                        {type}
                      </span>
                      <span className={`text-[10px] ${isSelected ? 'text-gray-500' : 'text-gray-400'}`}>
                        {config.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Choley Chawal Combo Side Selection - House of Tikka's */}
          {showCholeyChawalSideSelector && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <ChefHat className="w-4 h-4 text-orange-500" />
                <h3 className="font-semibold text-gray-800 text-sm tracking-wide uppercase">
                  Choose Option
                </h3>
                <Badge className="bg-orange-100 text-orange-600 border-0 text-[10px] font-semibold ml-auto">
                  Required
                </Badge>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {choleyChawalSideOptions.map(option => {
                  const isSelected = selectedSideOption === option;
                  return (
                    <button
                      key={option}
                      onClick={() => setSelectedSideOption(option)}
                      className={`
                        relative flex flex-col items-center gap-1.5 p-4 rounded-xl border-2 transition-all duration-200
                        ${isSelected 
                          ? 'bg-orange-50 border-orange-300 ring-2 ring-orange-500 shadow-md scale-[1.02]' 
                          : 'bg-white border-gray-200 hover:border-gray-300 hover:shadow-sm'
                        }
                      `}
                    >
                      {isSelected && (
                        <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center shadow-sm">
                          <Check className="w-3 h-3 text-white" />
                        </span>
                      )}
                      <span className={`font-semibold text-sm ${isSelected ? 'text-gray-900' : 'text-gray-600'}`}>
                        {option}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Paneer Butter Masala Combo Side Selection - House of Tikka's */}
          {showPaneerButterSideSelector && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <ChefHat className="w-4 h-4 text-orange-500" />
                <h3 className="font-semibold text-gray-800 text-sm tracking-wide uppercase">
                  Choose Side
                </h3>
                <Badge className="bg-orange-100 text-orange-600 border-0 text-[10px] font-semibold ml-auto">
                  Required
                </Badge>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {paneerButterSideOptions.map(option => {
                  const isSelected = selectedSideOption === option;
                  return (
                    <button
                      key={option}
                      onClick={() => setSelectedSideOption(option)}
                      className={`
                        relative flex flex-col items-center gap-1.5 p-4 rounded-xl border-2 transition-all duration-200
                        ${isSelected 
                          ? 'bg-orange-50 border-orange-300 ring-2 ring-orange-500 shadow-md scale-[1.02]' 
                          : 'bg-white border-gray-200 hover:border-gray-300 hover:shadow-sm'
                        }
                      `}
                    >
                      {isSelected && (
                        <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center shadow-sm">
                          <Check className="w-3 h-3 text-white" />
                        </span>
                      )}
                      <span className={`font-semibold text-sm ${isSelected ? 'text-gray-900' : 'text-gray-600'}`}>
                        {option}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Chilli Paneer Combo Side Selection - House of Tikka's */}
          {showChilliPaneerSideSelector && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <ChefHat className="w-4 h-4 text-orange-500" />
                <h3 className="font-semibold text-gray-800 text-sm tracking-wide uppercase">
                  Choose Side
                </h3>
                <Badge className="bg-orange-100 text-orange-600 border-0 text-[10px] font-semibold ml-auto">
                  Required
                </Badge>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {chilliPaneerSideOptions.map(option => {
                  const isSelected = selectedSideOption === option;
                  return (
                    <button
                      key={option}
                      onClick={() => setSelectedSideOption(option)}
                      className={`
                        relative flex flex-col items-center gap-1.5 p-4 rounded-xl border-2 transition-all duration-200
                        ${isSelected 
                          ? 'bg-orange-50 border-orange-300 ring-2 ring-orange-500 shadow-md scale-[1.02]' 
                          : 'bg-white border-gray-200 hover:border-gray-300 hover:shadow-sm'
                        }
                      `}
                    >
                      {isSelected && (
                        <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center shadow-sm">
                          <Check className="w-3 h-3 text-white" />
                        </span>
                      )}
                      <span className={`font-semibold text-sm ${isSelected ? 'text-gray-900' : 'text-gray-600'}`}>
                        {option}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* House of Tikka's - Noodle or Rice selector */}
          {showNoodleRiceSelector && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <ChefHat className="w-4 h-4 text-orange-500" />
                <h3 className="font-semibold text-gray-800 text-sm tracking-wide uppercase">
                  Noodle or Rice?
                </h3>
                <Badge className="bg-orange-100 text-orange-600 border-0 text-[10px] font-semibold ml-auto">
                  Required
                </Badge>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {noodleRiceOptions.map(option => {
                  const isSelected = selectedSideOption === option;
                  return (
                    <button
                      key={option}
                      onClick={() => setSelectedSideOption(option)}
                      className={`
                        relative flex flex-col items-center gap-1.5 p-4 rounded-xl border-2 transition-all duration-200
                        ${isSelected 
                          ? 'bg-orange-50 border-orange-300 ring-2 ring-orange-500 shadow-md scale-[1.02]' 
                          : 'bg-white border-gray-200 hover:border-gray-300 hover:shadow-sm'
                        }
                      `}
                    >
                      {isSelected && (
                        <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center shadow-sm">
                          <Check className="w-3 h-3 text-white" />
                        </span>
                      )}
                      <span className={`font-semibold text-sm ${isSelected ? 'text-gray-900' : 'text-gray-600'}`}>
                        {option}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* House of Tikka's - Dry or Gravy selector */}
          {showDryGravySelector && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <ChefHat className="w-4 h-4 text-orange-500" />
                <h3 className="font-semibold text-gray-800 text-sm tracking-wide uppercase">
                  Dry or Gravy?
                </h3>
                <Badge className="bg-orange-100 text-orange-600 border-0 text-[10px] font-semibold ml-auto">
                  Required
                </Badge>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {dryGravyOptions.map(option => {
                  const isSelected = selectedSideOption === option;
                  return (
                    <button
                      key={option}
                      onClick={() => setSelectedSideOption(option)}
                      className={`
                        relative flex flex-col items-center gap-1.5 p-4 rounded-xl border-2 transition-all duration-200
                        ${isSelected 
                          ? 'bg-orange-50 border-orange-300 ring-2 ring-orange-500 shadow-md scale-[1.02]' 
                          : 'bg-white border-gray-200 hover:border-gray-300 hover:shadow-sm'
                        }
                      `}
                    >
                      {isSelected && (
                        <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center shadow-sm">
                          <Check className="w-3 h-3 text-white" />
                        </span>
                      )}
                      <span className={`font-semibold text-sm ${isSelected ? 'text-gray-900' : 'text-gray-600'}`}>
                        {option}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* House of Tikka's - Tandoori Parantha Filling selector */}
          {showParanthaFillingSelector && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <ChefHat className="w-4 h-4 text-orange-500" />
                <h3 className="font-semibold text-gray-800 text-sm tracking-wide uppercase">
                  Choose Filling
                </h3>
                <Badge className="bg-orange-100 text-orange-600 border-0 text-[10px] font-semibold ml-auto">
                  Required
                </Badge>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {paranthaFillingOptions.map(option => {
                  const isSelected = selectedSideOption === option;
                  return (
                    <button
                      key={option}
                      onClick={() => setSelectedSideOption(option)}
                      className={`
                        relative flex flex-col items-center gap-1.5 p-4 rounded-xl border-2 transition-all duration-200
                        ${isSelected 
                          ? 'bg-orange-50 border-orange-300 ring-2 ring-orange-500 shadow-md scale-[1.02]' 
                          : 'bg-white border-gray-200 hover:border-gray-300 hover:shadow-sm'
                        }
                      `}
                    >
                      {isSelected && (
                        <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center shadow-sm">
                          <Check className="w-3 h-3 text-white" />
                        </span>
                      )}
                      <span className={`font-semibold text-sm ${isSelected ? 'text-gray-900' : 'text-gray-600'}`}>
                        {option}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Portion Selection */}
          {item.portions.length > 1 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Leaf className="w-4 h-4 text-orange-500" />
                <h3 className="font-semibold text-gray-800 text-sm tracking-wide uppercase">
                  Choose Portion
                </h3>
              </div>
              <div className="space-y-2">
                {item.portions.map((portion) => {
                  const isSelected = selectedPortion === portion.id;
                  return (
                    <button
                      key={portion.id}
                      onClick={() => {
                        setSelectedPortion(portion.id);
                        setSelectedCrust('');
                      }}
                      disabled={portion.out_of_stock}
                      className={`
                        w-full flex items-center justify-between p-3.5 rounded-xl border-2 transition-all duration-200
                        ${portion.out_of_stock 
                          ? 'opacity-50 cursor-not-allowed border-gray-200 bg-gray-50' 
                          : isSelected
                            ? 'border-orange-400 bg-orange-50 ring-1 ring-orange-400 shadow-sm'
                            : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm'
                        }
                      `}
                    >
                      <div className="flex items-center gap-3">
                        <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors
                          ${isSelected ? 'border-orange-500 bg-orange-500' : 'border-gray-300'}
                        `}>
                          {isSelected && <Check className="w-3 h-3 text-white" />}
                        </span>
                        <span className={`font-medium ${isSelected ? 'text-gray-900' : 'text-gray-600'}`}>
                          {portion.name}
                        </span>
                        {portion.out_of_stock && (
                          <Badge variant="secondary" className="text-[10px] bg-red-100 text-red-600 border-0">
                            Out of Stock
                          </Badge>
                        )}
                      </div>
                      <span className={`text-lg font-bold ${isSelected ? 'text-orange-600' : 'text-gray-700'}`}>
                        ₹{portion.price}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Single portion - just show the price, no selection needed */}
          {item.portions.length === 1 && (
            <div className="flex items-center justify-between py-2">
              <span className="text-sm text-gray-500 font-medium">{item.portions[0].name}</span>
              <span className="text-lg font-bold text-orange-600">₹{item.portions[0].price}</span>
            </div>
          )}

          {/* Crust Selection - Only show for pizza items with available crusts */}
          {availableCrusts.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <ChefHat className="w-4 h-4 text-orange-500" />
                <h3 className="font-semibold text-gray-800 text-sm tracking-wide uppercase">
                  Choose Crust
                </h3>
                <Badge className="bg-gray-100 text-gray-500 border-0 text-[10px] font-semibold ml-auto">
                  Optional
                </Badge>
              </div>
              <div className="space-y-2">
                <button
                  onClick={() => setSelectedCrust('')}
                  className={`
                    w-full flex items-center justify-between p-3.5 rounded-xl border-2 transition-all duration-200
                    ${selectedCrust === ''
                      ? 'border-orange-400 bg-orange-50 ring-1 ring-orange-400 shadow-sm'
                      : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm'
                    }
                  `}
                >
                  <div className="flex items-center gap-3">
                    <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors
                      ${selectedCrust === '' ? 'border-orange-500 bg-orange-500' : 'border-gray-300'}
                    `}>
                      {selectedCrust === '' && <Check className="w-3 h-3 text-white" />}
                    </span>
                    <span className={`font-medium ${selectedCrust === '' ? 'text-gray-900' : 'text-gray-600'}`}>Regular Crust</span>
                  </div>
                  <span className="text-lg font-bold text-gray-400">₹0</span>
                </button>
                {availableCrusts.map((crust: PizzaCrustOption) => {
                  const isSelected = selectedCrust === crust.id;
                  return (
                    <button
                      key={crust.id}
                      onClick={() => setSelectedCrust(crust.id)}
                      disabled={crust.out_of_stock}
                      className={`
                        w-full flex items-center justify-between p-3.5 rounded-xl border-2 transition-all duration-200
                        ${crust.out_of_stock
                          ? 'opacity-50 cursor-not-allowed border-gray-200 bg-gray-50'
                          : isSelected
                            ? 'border-orange-400 bg-orange-50 ring-1 ring-orange-400 shadow-sm'
                            : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm'
                        }
                      `}
                    >
                      <div className="flex items-center gap-3">
                        <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors
                          ${isSelected ? 'border-orange-500 bg-orange-500' : 'border-gray-300'}
                        `}>
                          {isSelected && <Check className="w-3 h-3 text-white" />}
                        </span>
                        <span className={`font-medium ${isSelected ? 'text-gray-900' : 'text-gray-600'}`}>
                          {crust.name} {crust.out_of_stock && "(Out of Stock)"}
                        </span>
                      </div>
                      <span className={`text-lg font-bold ${isSelected ? 'text-orange-600' : 'text-gray-700'}`}>₹{crust.price}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity + Notes Row */}
          <div className="flex items-start gap-4">
            {/* Quantity */}
            <div className="flex-shrink-0">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Qty</h3>
              <div className="flex items-center bg-gray-100 rounded-xl overflow-hidden">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1}
                  className="w-9 h-9 flex items-center justify-center text-gray-500 hover:bg-gray-200 transition-colors disabled:opacity-30"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-8 text-center font-bold text-gray-800 text-sm">{quantity}</span>
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  className="w-9 h-9 flex items-center justify-center text-gray-500 hover:bg-gray-200 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Special Instructions */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 mb-2">
                <StickyNote className="w-3.5 h-3.5 text-gray-400" />
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Special Instructions</h3>
              </div>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any special requests?"
                className="w-full p-2.5 text-sm border border-gray-200 rounded-xl resize-none bg-gray-50 focus:bg-white focus:border-orange-300 focus:ring-1 focus:ring-orange-300 focus:outline-none transition-all placeholder:text-gray-400"
                rows={2}
              />
            </div>
          </div>
        </div>

        {/* Footer - Fixed at bottom */}
        <div className="border-t border-gray-100 bg-white px-5 py-4">
          <button
            onClick={handleAddToCart}
            disabled={isAddDisabled}
            className={`
              w-full h-12 rounded-xl font-semibold text-base flex items-center justify-between px-5 transition-all duration-200 shadow-lg
              ${isAddDisabled
                ? 'bg-gray-200 text-gray-400 cursor-not-allowed shadow-none'
                : 'bg-gradient-to-r from-orange-500 to-orange-600 text-white hover:from-orange-600 hover:to-orange-700 active:scale-[0.98] shadow-orange-200'
              }
            `}
          >
            <span className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Add Item
            </span>
            <span className="text-lg font-bold">₹{getTotalPrice()}</span>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ItemCustomizationModal;
