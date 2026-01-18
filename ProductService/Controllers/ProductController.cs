using Humanizer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ProductService.Data;
using ProductService.Models;

namespace ProductService.Controllers;

[ApiController]
[Route("api/products")]
public class ProductController : ControllerBase
{
    private readonly ProductDbContext _context;

    public ProductController(ProductDbContext context)
    {
        _context = context;
    }

    // GET: /api/products
    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> GetAll()
    {
        var products = await _context.Products.ToListAsync();
        return Ok(products);
    }

    // GET: /api/products/{id}
    [HttpGet("{id:guid}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetById(Guid id)
    {
        var product = await _context.Products.FindAsync(id);
        return product == null
            ? NotFound(new { Message = "Product not found." })
            : Ok(product);
    }

    // POST: /api/products
    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Create([FromForm] ProductCreateDto dto)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        if (dto.Image == null || dto.Image.Length == 0)
            return BadRequest("Image is required.");
        
        var imageFolder = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot/images");
        if (!Directory.Exists(imageFolder))
        {
            Directory.CreateDirectory(imageFolder);
        }
        
        // Generate unique filename
        var fileName = Guid.NewGuid() + Path.GetExtension(dto.Image.FileName);
        var savePath = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot/images", fileName);

        // Save to wwwroot/images
        using (var stream = new FileStream(savePath, FileMode.Create))
        {
            await dto.Image.CopyToAsync(stream);
        }

        var product = new Product
        {
            Id = Guid.NewGuid(),
            Name = dto.Name,
            Description = dto.Description,
            Category = dto.Category,
            Price = dto.Price,
            ImageUrl = $"/images/{fileName}" // ✅ Save path in DB
        };

        _context.Products.Add(product);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = product.Id }, product);
    }

    // PUT: /api/products/{id}
    [HttpPut("{id:guid}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update(Guid id, [FromBody] Product updatedProduct)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        var existingProduct = await _context.Products.FindAsync(id);
        if (existingProduct == null)
            return NotFound(new { Message = "Product not found for update." });

        existingProduct.Name = updatedProduct.Name;
        existingProduct.Description = updatedProduct.Description;
        existingProduct.Category = updatedProduct.Category;
        existingProduct.Price = updatedProduct.Price;
        existingProduct.ImageUrl = updatedProduct.ImageUrl; // ✅ Allow updating image

        await _context.SaveChangesAsync();
        return Ok(existingProduct);
    }

    // DELETE: /api/products/{id}
    [HttpDelete("{id:guid}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var product = await _context.Products.FindAsync(id);
        if (product == null)
            return NotFound(new { Message = "Product not found for deletion." });

        _context.Products.Remove(product);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}
