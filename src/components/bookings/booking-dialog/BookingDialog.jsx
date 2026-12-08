import { useState, useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { format } from "date-fns";
import { CalendarIcon, Building2 } from "lucide-react";
import { Link } from "react-router";
import {
  useCreateBookingMutation,
  useGetHotelAvailabilityQuery,
  useValidatePromoMutation,
  useGetOffersByHotelQuery,
} from "@/lib/api";
import { useCurrency } from "@/lib/currency";
import { useUser } from "@clerk/clerk-react";
import { useNavigate } from "react-router";
import AvailabilitySidebar from "./AvailabilitySidebar";
import BookingConfirmationView from "./BookingConfirmationView";

import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import {
  Form,
  FormField,
  FormItem,
  FormControl,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

const todayMidnight = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

const bookingSchema = z
  .object({
    firstName: z.string().min(1, "First name is required"),
    lastName: z.string().min(1, "Last name is required"),
    email: z.string().email("A valid email is required"),
    phone: z
      .string()
      .regex(/\+?[0-9\s-]{8,18}/, "A valid phone number is required"),
    arrivalDate: z
      .date({ required_error: "Please select an arrival date" })
      .min(todayMidnight(), "Arrival date cannot be in the past"),
    departureDate: z
      .date({ required_error: "Please select a departure date" })
      .min(todayMidnight(), "Departure date cannot be in the past"),
    roomType: z.string().min(1, "Room type is required"),
    roomsCount: z.coerce.number().min(1, "At least 1 room is required").default(1),
    adults: z.coerce.number().min(1, "At least 1 adult is required"),
    children: z.coerce.number().min(0, "Children count is required"),
    paymentMethod: z
      .enum(["bank_transfer"])
      .default("bank_transfer"),
    specialRequests: z.string().optional(),
  })
  .refine((data) => data.departureDate > data.arrivalDate, {
    message: "Departure must be after arrival",
    path: ["departureDate"],
  });

const BookingDialog = ({ hotel, defaultRoomType = "single", triggerClassName = "" }) => {
  const { isSignedIn, user } = useUser();
  const navigate = useNavigate();
  const { formatPrice } = useCurrency();

  const role = user?.publicMetadata?.role;
  const isAdmin = role === "admin";
  const isPartner =
    role === "hotel_partner" ||
    role === "hotel" ||
    (!role && user?.unsafeMetadata?.intendedRole === "hotel_partner");
  const isBookingRestricted = isSignedIn && (isAdmin || isPartner);

  const [open, setOpen] = useState(false);
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const hotelId = hotel?._id;
  const [createBooking, { isLoading }] = useCreateBookingMutation();
  const [validatePromo, { isLoading: isCheckingPromo }] =
    useValidatePromoMutation();

  const form = useForm({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      arrivalDate: undefined,
      departureDate: undefined,
      roomType: defaultRoomType,
      roomsCount: 1,
      adults: 2,
      children: 0,
      paymentMethod: "bank_transfer",
      specialRequests: "",
    },
  });

  const arrivalDate = form.watch("arrivalDate");
  const departureDate = form.watch("departureDate");
  const selectedRoomType = form.watch("roomType") || "single";
  const roomsCount = Math.max(1, Number(form.watch("roomsCount")) || 1);

  const checkInIso = arrivalDate ? format(arrivalDate, "yyyy-MM-dd") : undefined;
  const checkOutIso = departureDate
    ? format(departureDate, "yyyy-MM-dd")
    : undefined;

  const { data: availability } = useGetHotelAvailabilityQuery(
    { id: hotelId, checkIn: checkInIso, checkOut: checkOutIso },
    { skip: !hotelId }
  );
  const { data: offersData } = useGetOffersByHotelQuery(hotelId, {
    skip: !hotelId,
  });
  const activeOffers = offersData?.offers || [];

  const roomTypes = useMemo(() => {
    const raw =
      availability?.roomTypes?.length
        ? availability.roomTypes
        : hotel?.roomTypes?.length
        ? hotel.roomTypes
        : [];
    return raw
      .filter((r) => r.isActive !== false)
      .map((r) => ({ ...r, roomKey: r.roomKey || r.type }));
  }, [availability, hotel]);

  // Pre-fill signed-in Clerk user details
  useEffect(() => {
    if (user) {
      if (!form.getValues("firstName") && user.firstName) {
        form.setValue("firstName", user.firstName);
      }
      if (!form.getValues("lastName") && user.lastName) {
        form.setValue("lastName", user.lastName);
      }
      const primaryEmail = user.emailAddresses?.[0]?.emailAddress;
      if (!form.getValues("email") && primaryEmail) {
        form.setValue("email", primaryEmail);
      }
    }
  }, [user, form]);

  useEffect(() => {
    if (defaultRoomType) {
      form.setValue("roomType", defaultRoomType);
    } else if (roomTypes[0]?.roomKey || roomTypes[0]?.type) {
      form.setValue("roomType", roomTypes[0].roomKey || roomTypes[0].type);
    }
  }, [defaultRoomType, roomTypes, form]);

  const selectedRoomObj =
    roomTypes.find(
      (r) => (r.roomKey || r.type) === selectedRoomType || r.type === selectedRoomType
    ) || roomTypes[0];
  const selectedRoomKey = selectedRoomObj?.roomKey || selectedRoomObj?.type || "single";

  const availableRoomsForSelection = useMemo(() => {
    if (availability?.availableForRangeByRoomKey?.[selectedRoomKey] !== undefined) {
      return availability.availableForRangeByRoomKey[selectedRoomKey];
    }
    return Number(selectedRoomObj?.totalRooms ?? 1);
  }, [availability, selectedRoomKey, selectedRoomObj]);

  useEffect(() => {
    if (availableRoomsForSelection > 0 && roomsCount > availableRoomsForSelection) {
      form.setValue("roomsCount", availableRoomsForSelection);
    }
  }, [availableRoomsForSelection, roomsCount, form]);

  const nights = useMemo(() => {
    if (!arrivalDate || !departureDate) return 0;
    const diff = Math.ceil((departureDate - arrivalDate) / 86_400_000);
    return diff > 0 ? diff : 0;
  }, [arrivalDate, departureDate]);

  const subtotal =
    nights *
    roomsCount *
    (Number(selectedRoomObj?.price) || Number(hotel?.price) || 0);
  const discountAmount = useMemo(() => {
    if (!appliedPromo || subtotal <= 0) return 0;
    return Math.round(((subtotal * appliedPromo.discountPercent) / 100) * 100) / 100;
  }, [appliedPromo, subtotal]);
  const totalPrice = Math.max(0, subtotal - discountAmount);

  // Compute unavailable dates for currently selected room category
  const bookedDates = useMemo(() => {
    const rawKeys =
      availability?.unavailableDatesByRoomType?.[selectedRoomKey] ||
      availability?.unavailableDatesByRoomType?.[selectedRoomObj?.type] ||
      availability?.fullyBookedDates ||
      [];
    return rawKeys.map((iso) => new Date(`${iso}T00:00:00`));
  }, [availability, selectedRoomKey, selectedRoomObj]);

  const isDateBooked = (date) =>
    bookedDates.some((b) => b.toDateString() === date.toDateString());
  const isPastDate = (date) => date < todayMidnight();

  const handleApplyPromo = async () => {
    if (!promoInput.trim()) return;
    try {
      const res = await validatePromo({
        promoCode: promoInput.trim(),
        subtotal: subtotal || selectedRoomObj?.price || 100,
        roomType: selectedRoomObj?.type || selectedRoomType,
        roomKey: selectedRoomKey,
        hotelId,
        nights: nights || 1,
      }).unwrap();
      setAppliedPromo(res);
      toast.success(`Promo ${res.code} applied (${res.discountPercent}% off)!`);
    } catch (err) {
      setAppliedPromo(null);
      toast.error(err?.data?.message || "Promo code not valid for this selection");
    }
  };

  const onSubmit = async (values) => {
    try {
      const result = await createBooking({
        hotelId,
        ...values,
        paymentMethod: "bank_transfer",
        roomKey: selectedRoomKey,
        roomType: selectedRoomObj?.type || selectedRoomKey,
        roomsCount: Number(values.roomsCount) || 1,
        arrivalDate: values.arrivalDate.toISOString(),
        departureDate: values.departureDate.toISOString(),
        promoCode: appliedPromo?.code || "",
        payment: totalPrice,
      }).unwrap();

      setConfirmedOrder({
        booking: result.booking,
        bankDetails: result.bankDetails,
        paymentHoldHours: result.paymentHoldHours,
        freeCancellationDays: result.freeCancellationDays,
        adminWhatsappUrl: result.adminWhatsappUrl,
        adminSupportEmail: result.adminSupportEmail,
        totalPrice,
        nights,
        roomsCount: Number(values.roomsCount) || 1,
        roomName: selectedRoomObj?.name,
      });

      toast.success(
        `Room held (${result.booking?.bookingRef || ""})! Complete bank transfer within ${
          result.paymentHoldHours || 12
        }h.`
      );
    } catch (err) {
      toast.error(err?.data?.message || "Booking failed. Please check your dates.");
    }
  };

  const handleTriggerClick = (e) => {
    if (isBookingRestricted) {
      e.preventDefault();
      toast.info(
        isAdmin
          ? "Administrator accounts cannot book hotels. Use a Traveler account to place reservations."
          : "Hotel Partner accounts cannot book hotels. Use a separate Traveler account to place reservations."
      );
      return;
    }
    if (!isSignedIn) {
      e.preventDefault();
      toast.info("Please sign in to book your stay");
      navigate("/sign-in");
      return;
    }
    setConfirmedOrder(null);
    setOpen(true);
  };

  if (isBookingRestricted) {
    return (
      <Button
        size="lg"
        type="button"
        variant="outline"
        onClick={() => navigate(isAdmin ? "/admin" : "/partner")}
        className="border-amber-400/50 bg-white/10 hover:bg-white/20 text-amber-300 hover:text-amber-200 font-semibold px-5"
      >
        {isAdmin
          ? "Admin Preview · Back to Console"
          : "Partner Preview · Back to Portal"}
      </Button>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" className={triggerClassName} onClick={handleTriggerClick}>
          Book Now
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-5xl w-11/12 max-h-[90vh] overflow-y-auto rounded-2xl">
        {confirmedOrder ? (
          <BookingConfirmationView
            hotel={hotel}
            confirmedOrder={confirmedOrder}
            formatPrice={formatPrice}
            onViewBookings={() => {
              setOpen(false);
              navigate("/account");
            }}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
            <AvailabilitySidebar
              selectedRoomName={selectedRoomObj?.name}
              bookedDates={bookedDates}
              isDateBooked={isDateBooked}
              isPastDate={isPastDate}
              activeOffers={activeOffers}
              onSelectPromoCode={setPromoInput}
            />

            {/* Right Column: Reservation & WhatsApp Store Form */}
            <div className="md:col-span-3">
              <DialogHeader>
                <DialogTitle className="text-xl font-bold">
                  Reserve Your Stay — {hotel?.name}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Bank Transfer checkout managed by StayLux Admin. Bank details
                  appear immediately after reserving, and rooms are held for 12
                  hours while you complete the transfer.
                </DialogDescription>
              </DialogHeader>

              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(onSubmit)}
                  className="space-y-3.5 mt-3"
                >
                  <div className="grid grid-cols-2 gap-3">
                    <FormField
                      name="firstName"
                      control={form.control}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>First Name</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="First name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      name="lastName"
                      control={form.control}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Last Name</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Last name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <FormField
                      name="email"
                      control={form.control}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input
                              type="email"
                              {...field}
                              placeholder="you@example.com"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      name="phone"
                      control={form.control}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>WhatsApp / Phone</FormLabel>
                          <FormControl>
                            <Input
                              type="tel"
                              {...field}
                              placeholder="+94 77 123 4567"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Arrival & Departure */}
                  <div className="grid grid-cols-2 gap-3">
                    <FormField
                      name="arrivalDate"
                      control={form.control}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Check-In</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button
                                variant="outline"
                                className="flex justify-between w-full font-normal"
                              >
                                {field.value
                                  ? format(field.value, "PPP")
                                  : "Select check-in"}
                                <CalendarIcon className="h-4 w-4 opacity-60" />
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                              <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                disabled={(d) =>
                                  isPastDate(d) ||
                                  isDateBooked(d) ||
                                  (departureDate && d >= departureDate)
                                }
                              />
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      name="departureDate"
                      control={form.control}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Check-Out</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button
                                variant="outline"
                                className="flex justify-between w-full font-normal"
                              >
                                {field.value
                                  ? format(field.value, "PPP")
                                  : "Select check-out"}
                                <CalendarIcon className="h-4 w-4 opacity-60" />
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                              <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                disabled={(d) =>
                                  isPastDate(d) ||
                                  (arrivalDate ? d <= arrivalDate : d <= todayMidnight())
                                }
                              />
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Room Category, Room Quantity & Guest Counts */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <FormField
                      name="roomType"
                      control={form.control}
                      render={({ field }) => (
                        <FormItem>
                          <div className="flex items-center justify-between">
                            <FormLabel>Room Category</FormLabel>
                            <span
                              className={`text-[11px] font-semibold ${
                                availableRoomsForSelection === 0
                                  ? "text-red-600"
                                  : availableRoomsForSelection <= 2
                                  ? "text-amber-600"
                                  : "text-emerald-700"
                              }`}
                            >
                              {availableRoomsForSelection === 0
                                ? "Sold out for dates"
                                : `${availableRoomsForSelection} available`}
                            </span>
                          </div>
                          <Select
                            value={field.value}
                            onValueChange={(val) => {
                              field.onChange(val);
                              setAppliedPromo(null);
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select room" />
                            </SelectTrigger>
                            <SelectContent>
                              {roomTypes.map((rt) => {
                                const rk = rt.roomKey || rt.type;
                                const avail =
                                  availability?.availableForRangeByRoomKey?.[rk] ??
                                  rt.totalRooms;
                                return (
                                  <SelectItem key={rk} value={rk}>
                                    {rt.name} ({formatPrice(rt.price)}) — {avail} left
                                  </SelectItem>
                                );
                              })}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      name="roomsCount"
                      control={form.control}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Number of Rooms</FormLabel>
                          <Select
                            value={String(field.value || 1)}
                            onValueChange={(v) => field.onChange(Number(v))}
                            disabled={availableRoomsForSelection === 0}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Rooms" />
                            </SelectTrigger>
                            <SelectContent>
                              {Array.from(
                                {
                                  length: Math.max(
                                    1,
                                    Math.min(10, availableRoomsForSelection || 1)
                                  ),
                                },
                                (_, i) => i + 1
                              ).map((num) => (
                                <SelectItem key={num} value={String(num)}>
                                  {num} {num === 1 ? "Room" : "Rooms"}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <FormField
                      name="adults"
                      control={form.control}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Adults</FormLabel>
                          <Select
                            value={String(field.value)}
                            onValueChange={(v) => field.onChange(Number(v))}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Adults" />
                            </SelectTrigger>
                            <SelectContent>
                              {[1, 2, 3, 4, 5, 6, 8, 10].map((num) => (
                                <SelectItem key={num} value={String(num)}>
                                  {num} {num === 1 ? "Adult" : "Adults"}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      name="children"
                      control={form.control}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Children</FormLabel>
                          <Select
                            value={String(field.value)}
                            onValueChange={(v) => field.onChange(Number(v))}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Children" />
                            </SelectTrigger>
                            <SelectContent>
                              {[0, 1, 2, 3, 4, 5, 6].map((num) => (
                                <SelectItem key={num} value={String(num)}>
                                  {num} {num === 1 ? "Child" : "Children"}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Promo Code & Checkout Method */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <FormLabel>Promo Code</FormLabel>
                      <div className="flex gap-2 mt-2">
                        <Input
                          value={promoInput}
                          onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                          placeholder={
                            activeOffers[0]?.code
                              ? `e.g. ${activeOffers[0].code}`
                              : "Enter promo code"
                          }
                        />
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={isCheckingPromo || !promoInput.trim()}
                          onClick={handleApplyPromo}
                        >
                          Apply
                        </Button>
                      </div>
                    </div>

                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 space-y-1">
                      <p className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-amber-700" />
                        Payment Method: Bank Transfer Only
                      </p>
                      <p className="text-[11px] text-amber-900 leading-relaxed">
                        StayLux bank details display next. Submit your bank slip
                        directly on the next screen or via StayLux Admin
                        WhatsApp within 12 hours. Free refund up to 7 days
                        before arrival.
                      </p>
                    </div>
                  </div>

                  <FormField
                    name="specialRequests"
                    control={form.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Special Requests</FormLabel>
                        <FormControl>
                          <Textarea
                            rows={2}
                            {...field}
                            placeholder="Airport pickup, late check-in, dietary preferences..."
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <p className="text-[11px] text-muted-foreground">
                    By reserving, you agree to StayLux&apos;s{" "}
                    <Link
                      to="/terms"
                      target="_blank"
                      className="underline font-medium text-neutral-800"
                    >
                      Terms &amp; 7-Day Cancellation Policy
                    </Link>{" "}
                    and{" "}
                    <Link
                      to="/privacy-policy"
                      target="_blank"
                      className="underline font-medium text-neutral-800"
                    >
                      Privacy Policy
                    </Link>
                    .
                  </p>

                  {/* Price Summary & Submit */}
                  <DialogFooter className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t">
                    <div className="text-left">
                      {nights > 0 ? (
                        <>
                          <p className="text-xs text-muted-foreground">
                            {roomsCount} room{roomsCount > 1 ? "s" : ""} × {nights} night
                            {nights > 1 ? "s" : ""} ×{" "}
                            {formatPrice(selectedRoomObj?.price || hotel?.price)}
                            {discountAmount > 0 &&
                              ` − ${formatPrice(discountAmount)} (${appliedPromo?.code})`}
                          </p>
                          <p className="text-xl font-bold text-gray-900">
                            Total: {formatPrice(totalPrice)}
                          </p>
                        </>
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          Select dates to see total ({formatPrice(selectedRoomObj?.price)} / night)
                        </p>
                      )}
                    </div>

                    <div className="flex gap-2">
                      <DialogClose asChild>
                        <Button type="button" variant="outline">
                          Close
                        </Button>
                      </DialogClose>
                      <Button
                        type="submit"
                        disabled={
                          isLoading ||
                          roomTypes.length === 0 ||
                          availableRoomsForSelection === 0
                        }
                        className="bg-neutral-950 hover:bg-neutral-800 text-white gap-2"
                      >
                        <Building2 className="h-4 w-4 text-amber-400" />
                        {isLoading
                          ? "Holding Room..."
                          : "Reserve & View Bank Details"}
                      </Button>
                    </div>
                  </DialogFooter>
                </form>
              </Form>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default BookingDialog;
