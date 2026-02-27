import { Search } from "lucide-react";

const SearchInput = () => {
  return (
    <div className="hidden md:block relative w-[45%]">
      <form action="/search" method="get" className="flex items-center bg-cinstit-secondary px-5 py-3 rounded-full w-full">
        <Search className="text-cinstit-brown opacity-80 w-5 h-5 mr-2" />
        <input
          type="text"
          name="q"
          placeholder="Cauta produsul dorit"
          className="w-full bg-transparent outline-none text-cinstit-brown placeholder:text-cinstit-brown/50 font-semibold"
        />
      </form>
    </div>
  );
};

export default SearchInput;
