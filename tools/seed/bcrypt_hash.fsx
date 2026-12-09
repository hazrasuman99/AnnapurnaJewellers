// Hashes passwords with the same BCrypt library UserService uses.
// Usage: dotnet fsi bcrypt_hash.fsx <password> [<password> ...]
// Prints one hash per line, in the same order.
#r "nuget: BCrypt.Net-Next, 4.0.3"

for pw in fsi.CommandLineArgs |> Array.skip 1 do
    printfn "%s" (BCrypt.Net.BCrypt.HashPassword(pw))
